/**
 * Seamless equal-power crossfade looper using the Web Audio API.
 * Eliminates MP3 encoder padding gaps and trailing silence/fades by
 * trimming silent edges from the decoded AudioBuffer and overlapping
 * each repeat with sample-accurate scheduling and a sin/cos crossfade.
 */

interface TrimBounds {
  start: number;
  end: number;
}

function findTrimBounds(buffer: AudioBuffer): TrimBounds {
  const {length, sampleRate, numberOfChannels} = buffer;
  const windowSize = Math.max(1, Math.floor(sampleRate * 0.02)); // 20ms RMS window

  const windowRms = (offset: number): number => {
    const count = Math.min(windowSize, length - offset);
    if (count <= 0) return 0;
    let sumSq = 0;
    for (let ch = 0; ch < numberOfChannels; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < count; i++) {
        const s = data[offset + i];
        sumSq += s * s;
      }
    }
    return Math.sqrt(sumSq / (count * numberOfChannels));
  };

  // Determine peak RMS so trimming adapts naturally to the clip's loudness
  let peakRms = 0;
  for (let i = 0; i < length; i += windowSize) {
    const rms = windowRms(i);
    if (rms > peakRms) peakRms = rms;
  }

  if (peakRms === 0) {
    return {start: 0, end: buffer.duration};
  }

  // Trim true silence at start (> 2% of peak RMS)
  const startThreshold = peakRms * 0.02;
  let startSample = 0;
  for (let i = 0; i < length; i += windowSize) {
    if (windowRms(i) >= startThreshold) {
      startSample = Math.max(0, i);
      break;
    }
  }

  // Trim fading/quiet tail (> 8% of peak RMS) so the song never feels like it stopped
  const endThreshold = peakRms * 0.08;
  let endSample = length;
  for (let i = length - windowSize; i > startSample; i -= windowSize) {
    if (windowRms(i) >= endThreshold) {
      endSample = Math.min(length, i + windowSize);
      break;
    }
  }

  const start = startSample / sampleRate;
  const end = endSample / sampleRate;
  if (end - start < 2) {
    return {start: 0, end: buffer.duration};
  }
  return {start, end};
}

function buildEqualPowerCurve(
  direction: 'in' | 'out',
  steps = 64,
): Float32Array {
  const curve = new Float32Array(steps);
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    curve[i] =
      direction === 'in'
        ? Math.sin(t * Math.PI * 0.5)
        : Math.cos(t * Math.PI * 0.5);
  }
  return curve;
}

const FADE_IN_CURVE = buildEqualPowerCurve('in');
const FADE_OUT_CURVE = buildEqualPowerCurve('out');

interface ActiveVoice {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

export class SeamlessAudioLooper {
  private url: string;
  private ctx: AudioContext | null = null;
  private buffer: AudioBuffer | null = null;
  private trim: TrimBounds = {start: 0, end: 0};
  private loadPromise: Promise<AudioBuffer> | null = null;
  private schedulerId: number | null = null;
  private nextStartTime = 0;
  private playing = false;
  private voices = new Set<ActiveVoice>();
  private fadeSeconds = 1.4;
  private onStateChange: (playing: boolean) => void;

  constructor(url: string, onStateChange: (playing: boolean) => void) {
    this.url = url;
    this.onStateChange = onStateChange;
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext})
          .webkitAudioContext;
      if (!AudioCtx) {
        throw new Error('Web Audio API unavailable');
      }
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  private loadBuffer(): Promise<AudioBuffer> {
    if (this.buffer) return Promise.resolve(this.buffer);
    if (this.loadPromise) return this.loadPromise;

    this.loadPromise = fetch(this.url)
      .then((res) => {
        if (!res.ok) throw new Error(`Audio fetch failed: ${res.status}`);
        return res.arrayBuffer();
      })
      .then((arrayBuffer) => {
        const ctx = this.ensureContext();
        return ctx.decodeAudioData(arrayBuffer);
      })
      .then((decoded) => {
        this.buffer = decoded;
        this.trim = findTrimBounds(decoded);
        return decoded;
      })
      .catch((err) => {
        this.loadPromise = null;
        throw err;
      });

    return this.loadPromise;
  }

  private schedulePass(startTime: number, applyFadeIn: boolean): void {
    const ctx = this.ctx;
    const buffer = this.buffer;
    if (!ctx || !buffer) return;

    const clipDuration = this.trim.end - this.trim.start;
    const crossfade = Math.min(this.fadeSeconds, clipDuration * 0.25);

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const gain = ctx.createGain();
    source.connect(gain);
    gain.connect(ctx.destination);

    if (applyFadeIn) {
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.setValueCurveAtTime(FADE_IN_CURVE, startTime, crossfade);
    } else {
      gain.gain.setValueAtTime(1, startTime);
    }

    const fadeOutStart = Math.max(startTime, startTime + clipDuration - crossfade);
    gain.gain.setValueCurveAtTime(FADE_OUT_CURVE, fadeOutStart, crossfade);

    const voice: ActiveVoice = {source, gain};
    this.voices.add(voice);
    source.onended = () => {
      this.voices.delete(voice);
      try {
        gain.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    };

    source.start(startTime, this.trim.start, clipDuration);
  }

  private tickScheduler = (): void => {
    if (!this.playing || !this.ctx || !this.buffer) return;

    const clipDuration = this.trim.end - this.trim.start;
    const crossfade = Math.min(this.fadeSeconds, clipDuration * 0.25);
    const step = Math.max(0.5, clipDuration - crossfade);
    const lookahead = 2.0;

    // If tab slept and nextStartTime fell far behind, snap cleanly to now
    if (this.nextStartTime < this.ctx.currentTime - 0.1) {
      this.nextStartTime = this.ctx.currentTime + 0.05;
    }

    while (this.nextStartTime < this.ctx.currentTime + lookahead) {
      const isFirst = this.voices.size === 0;
      this.schedulePass(this.nextStartTime, !isFirst);
      this.nextStartTime += step;
    }
  };

  async play(): Promise<void> {
    if (this.playing) return;
    try {
      const ctx = this.ensureContext();
      // Resume synchronously inside the user gesture before awaiting fetch/decode
      const resumePromise = ctx.state === 'suspended' ? ctx.resume() : Promise.resolve();
      await Promise.all([resumePromise, this.loadBuffer()]);

      if (!this.buffer) return;
      this.stopVoices();

      this.playing = true;
      this.nextStartTime = ctx.currentTime + 0.03;
      this.tickScheduler();

      if (this.schedulerId !== null) {
        window.clearInterval(this.schedulerId);
      }
      this.schedulerId = window.setInterval(this.tickScheduler, 250);
      this.onStateChange(true);
    } catch {
      this.playing = false;
      this.onStateChange(false);
    }
  }

  pause(): void {
    this.playing = false;
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    this.stopVoices();
    this.onStateChange(false);
  }

  resumeIfActive(): void {
    if (this.playing && this.ctx?.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggle(): void {
    if (this.playing) {
      this.pause();
    } else {
      void this.play();
    }
  }

  private stopVoices(): void {
    const ctx = this.ctx;
    this.voices.forEach(({source, gain}) => {
      try {
        if (ctx) {
          gain.gain.cancelScheduledValues(ctx.currentTime);
          gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime);
          gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.06);
          source.stop(ctx.currentTime + 0.07);
        } else {
          source.stop();
        }
      } catch {
        // Ignore already stopped sources
      }
    });
    this.voices.clear();
  }

  destroy(): void {
    this.pause();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
