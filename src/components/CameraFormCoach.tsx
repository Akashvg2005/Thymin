import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  SKELETON_CONNECTIONS,
  analyzePoseFrame,
  getFormModeForExercise,
  type FormFeedback,
  type FormState,
  type PoseLandmark,
} from '../lib/poseAnalysis';

type CameraStatus = 'idle' | 'loading' | 'active' | 'denied' | 'error';

const MEDIAPIPE_WASM_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm';
const MEDIAPIPE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

function speakCue(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.96;
    utter.pitch = 1;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore restricted speech synthesis contexts
  }
}

export function CameraFormCoach({
  exerciseId,
  exerciseName,
  autoStart = false,
  onRepCountChange,
}: {
  exerciseId?: string;
  exerciseName: string;
  autoStart?: boolean;
  onRepCountChange?: (reps: number) => void;
}) {
  const mode = getFormModeForExercise(exerciseId);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const landmarkerRef = useRef<{
    detectForVideo: (
      video: HTMLVideoElement,
      ts: number,
    ) => { landmarks?: PoseLandmark[][] };
    close?: () => void;
  } | null>(null);
  const formStateRef = useRef<FormState>({
    phase: mode === 'plank' ? 'hold' : 'up',
    reps: 0,
  });
  const lastSpeakRef = useRef<number>(0);
  const lastCueRef = useRef<string>('');
  const lastVideoTimeRef = useRef<number>(-1);

  const [status, setStatus] = useState<CameraStatus>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [voiceOn, setVoiceOn] = useState(false);
  const [feedback, setFeedback] = useState<FormFeedback>({
    quality: 'framing',
    cue: 'Tap Start camera to begin form guidance',
    detail: 'All pose analysis runs privately inside your phone browser.',
    reps: 0,
    phase: mode === 'plank' ? 'hold' : 'up',
    repCompleted: false,
  });

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx && canvasRef.current) {
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
    setStatus('idle');
  }, []);

  // Reset rep counter cleanly when switching exercises
  useEffect(() => {
    formStateRef.current = {
      phase: mode === 'plank' ? 'hold' : 'up',
      reps: 0,
    };
    setFeedback((prev) => ({
      ...prev,
      reps: 0,
      phase: mode === 'plank' ? 'hold' : 'up',
    }));
  }, [mode, exerciseId]);

  const voiceRef = useRef(voiceOn);
  voiceRef.current = voiceOn;

  const drawSkeleton = useCallback(
    (landmarks: PoseLandmark[], quality: FormFeedback['quality']) => {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      if (!canvas || !video) return;
      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const strokeColor =
        quality === 'good'
          ? '#86b89f'
          : quality === 'adjust'
            ? '#f0875a'
            : '#e6ede7';

      ctx.lineWidth = Math.max(3, Math.round(canvas.width / 160));
      ctx.lineCap = 'round';
      ctx.strokeStyle = strokeColor;

      for (const [aIdx, bIdx] of SKELETON_CONNECTIONS) {
        const a = landmarks[aIdx];
        const b = landmarks[bIdx];
        if (!a || !b) continue;
        if ((a.visibility ?? 1) < 0.35 || (b.visibility ?? 1) < 0.35) continue;
        ctx.beginPath();
        ctx.moveTo(a.x * canvas.width, a.y * canvas.height);
        ctx.lineTo(b.x * canvas.width, b.y * canvas.height);
        ctx.stroke();
      }

      ctx.fillStyle = '#fbf9f4';
      for (const idx of [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) {
        const lm = landmarks[idx];
        if (!lm || (lm.visibility ?? 1) < 0.35) continue;
        ctx.beginPath();
        ctx.arc(
          lm.x * canvas.width,
          lm.y * canvas.height,
          Math.max(4, Math.round(canvas.width / 110)),
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    },
    [],
  );

  const runLoop = useCallback(() => {
    const video = videoRef.current;
    const landmarker = landmarkerRef.current;
    if (!video || !landmarker || video.readyState < 2) {
      rafRef.current = requestAnimationFrame(runLoop);
      return;
    }

    if (video.currentTime !== lastVideoTimeRef.current) {
      lastVideoTimeRef.current = video.currentTime;
      try {
        const result = landmarker.detectForVideo(video, performance.now());
        const lm = result.landmarks?.[0];
        if (lm) {
          const { feedback: nextFb, nextState } = analyzePoseFrame(
            mode,
            lm,
            formStateRef.current,
          );
          if (nextState.reps !== formStateRef.current.reps) {
            onRepCountChange?.(nextState.reps);
          }
          formStateRef.current = nextState;
          drawSkeleton(lm, nextFb.quality);
          setFeedback(nextFb);

          // Throttle spoken cues gently so coaching stays calm, never noisy
          const now = Date.now();
          if (
            voiceRef.current &&
            (nextFb.repCompleted ||
              (nextFb.cue !== lastCueRef.current && now - lastSpeakRef.current > 3600))
          ) {
            lastCueRef.current = nextFb.cue;
            lastSpeakRef.current = now;
            speakCue(nextFb.cue);
          }
        } else {
          const ctx = canvasRef.current?.getContext('2d');
          if (ctx && canvasRef.current) {
            ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
          }
          setFeedback((prev) => ({
            ...prev,
            quality: 'framing',
            cue: 'Step back so your full body is visible',
            detail: 'Try propping your phone upright against a wall or bottle.',
          }));
        }
      } catch {
        // Skip occasional dropped frame cleanly
      }
    }

    rafRef.current = requestAnimationFrame(runLoop);
  }, [drawSkeleton, mode, onRepCountChange]);

  const startCamera = useCallback(
    async (requestedFacing: 'user' | 'environment' = facingMode) => {
      stopCamera();
      setErrorMsg('');
      setStatus('loading');

      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('error');
        setErrorMsg(
          'This browser does not support camera access. You can still follow the written steps and timer.',
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: requestedFacing,
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
          audio: false,
        });
        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        if (!landmarkerRef.current) {
          const vision = await import('@mediapipe/tasks-vision');
          const fileset = await vision.FilesetResolver.forVisionTasks(
            MEDIAPIPE_WASM_URL,
          );
          try {
            landmarkerRef.current = await vision.PoseLandmarker.createFromOptions(
              fileset,
              {
                baseOptions: {
                  modelAssetPath: MEDIAPIPE_MODEL_URL,
                  delegate: 'GPU',
                },
                runningMode: 'VIDEO',
                numPoses: 1,
              },
            );
          } catch {
            landmarkerRef.current = await vision.PoseLandmarker.createFromOptions(
              fileset,
              {
                baseOptions: {
                  modelAssetPath: MEDIAPIPE_MODEL_URL,
                  delegate: 'CPU',
                },
                runningMode: 'VIDEO',
                numPoses: 1,
              },
            );
          }
        }

        setStatus('active');
        rafRef.current = requestAnimationFrame(runLoop);
      } catch (err) {
        stopCamera();
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setStatus('denied');
          setErrorMsg(
            'Camera permission was declined. Enable camera access in your phone settings to use live form cues.',
          );
        } else {
          setStatus('error');
          setErrorMsg(
            'Could not start on-device pose tracking (check your connection the first time the model loads). You can continue with the timer.',
          );
        }
      }
    },
    [facingMode, runLoop, stopCamera],
  );

  useEffect(() => {
    if (autoStart) {
      void startCamera(facingMode);
    }
    return () => {
      stopCamera();
      landmarkerRef.current?.close?.();
      landmarkerRef.current = null;
    };
    // Run only on mount/unmount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function flipCamera() {
    const next = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(next);
    if (status === 'active') {
      void startCamera(next);
    }
  }

  const badgeClasses =
    feedback.quality === 'good'
      ? 'bg-accent text-on-accent'
      : feedback.quality === 'adjust'
        ? 'bg-support-bg text-support'
        : 'bg-surface/90 text-ink';

  const supportsReps = mode === 'squat' || mode === 'pushup' || mode === 'lunge';

  return (
    <div className="space-y-3">
      {/* Live privacy assurance */}
      <div className="flex items-center justify-between gap-2 rounded-2xl bg-soft/80 px-3.5 py-2 text-[11px] font-medium text-accent-text">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          On-device only — video is never uploaded or saved
        </span>
        {supportsReps && status === 'active' && (
          <span className="rounded-full bg-surface px-2.5 py-0.5 font-bold tabular-nums text-ink">
            {feedback.reps} {feedback.reps === 1 ? 'rep' : 'reps'}
          </span>
        )}
      </div>

      {/* Camera viewport */}
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-3xl border border-line bg-[#101613] sm:aspect-video">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={`h-full w-full object-cover ${
            facingMode === 'user' ? '-scale-x-100' : ''
          }`}
        />
        <canvas
          ref={canvasRef}
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${
            facingMode === 'user' ? '-scale-x-100' : ''
          }`}
          aria-hidden="true"
        />

        {/* Idle / Loading / Error overlays */}
        {status !== 'active' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#141d18]/92 px-6 text-center text-[#e6ede7]">
            {status === 'loading' ? (
              <>
                <Loader2 className="h-9 w-9 animate-spin text-[#86b89f]" />
                <p className="mt-3 font-display text-lg font-medium">
                  Preparing on-device guide…
                </p>
                <p className="mt-1 max-w-xs text-xs text-[#a6b7ac]">
                  Loading the lightweight pose model locally on your device.
                </p>
              </>
            ) : (
              <>
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#24342c] text-[#86b89f]">
                  {status === 'denied' || status === 'error' ? (
                    <CameraOff className="h-7 w-7" aria-hidden="true" />
                  ) : (
                    <Camera className="h-7 w-7" aria-hidden="true" />
                  )}
                </span>
                <h3 className="mt-4 font-display text-xl font-medium">
                  {exerciseName}
                </h3>
                <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#a6b7ac]">
                  {errorMsg ||
                    'Prop your phone upright so your body fits in frame. MindMotion checks joint angles locally and gives gentle form cues.'}
                </p>
                <button
                  type="button"
                  onClick={() => void startCamera(facingMode)}
                  className="tap-press mt-5 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#86b89f] px-6 py-3 text-sm font-semibold text-[#0f1915]"
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  Start camera coach
                </button>
              </>
            )}
          </div>
        )}

        {/* Live coaching overlay when camera is active */}
        {status === 'active' && (
          <>
            <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold shadow-sm ${badgeClasses}`}
              >
                {feedback.quality === 'good'
                  ? 'Good form'
                  : feedback.quality === 'adjust'
                    ? 'Gentle adjust'
                    : 'Frame check'}
              </span>
              {feedback.angleDeg !== undefined && (
                <span className="rounded-full bg-black/55 px-2.5 py-1 text-xs font-semibold tabular-nums text-white backdrop-blur-sm">
                  {feedback.angleDeg}°
                </span>
              )}
            </div>

            <div className="pointer-events-none absolute inset-x-3 bottom-3 rounded-2xl bg-black/62 p-3.5 text-white backdrop-blur-md">
              <p className="font-display text-base font-medium leading-snug sm:text-lg" aria-live="polite">
                {feedback.cue}
              </p>
              <p className="mt-0.5 text-xs text-white/80">{feedback.detail}</p>
            </div>
          </>
        )}
      </div>

      {/* Thumb-friendly controls */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={flipCamera}
          className="tap-press inline-flex min-h-11 items-center justify-center gap-1.5 rounded-2xl border border-line bg-surface px-3 text-xs font-semibold text-ink hover:bg-soft"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Flip
        </button>

        <button
          type="button"
          aria-pressed={voiceOn}
          onClick={() => setVoiceOn((v) => !v)}
          className={`tap-press inline-flex min-h-11 items-center justify-center gap-1.5 rounded-2xl border px-3 text-xs font-semibold ${
            voiceOn
              ? 'border-accent bg-soft text-accent-text'
              : 'border-line bg-surface text-ink hover:bg-soft'
          }`}
        >
          {voiceOn ? (
            <>
              <Volume2 className="h-4 w-4" aria-hidden="true" />
              Voice on
            </>
          ) : (
            <>
              <VolumeX className="h-4 w-4" aria-hidden="true" />
              Voice off
            </>
          )}
        </button>

        {status === 'active' ? (
          <button
            type="button"
            onClick={stopCamera}
            className="tap-press inline-flex min-h-11 items-center justify-center gap-1.5 rounded-2xl border border-line bg-danger-bg px-3 text-xs font-semibold text-danger"
          >
            <CameraOff className="h-4 w-4" aria-hidden="true" />
            Stop
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void startCamera(facingMode)}
            className="tap-press inline-flex min-h-11 items-center justify-center gap-1.5 rounded-2xl bg-accent px-3 text-xs font-semibold text-on-accent"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            Start
          </button>
        )}
      </div>

      <p className="text-[11px] leading-relaxed text-muted">
        General posture &amp; movement cues only—not medical, diagnostic, or
        physiotherapy advice. Stop right away if anything causes sharp pain.
      </p>
    </div>
  );
}
