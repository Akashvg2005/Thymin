export interface PoseLandmark {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

export type ExerciseFormMode =
  | 'squat'
  | 'pushup'
  | 'lunge'
  | 'plank'
  | 'upper-mobility'
  | 'general';

export type FormQuality = 'good' | 'adjust' | 'framing';

export interface FormState {
  phase: 'up' | 'down' | 'hold';
  reps: number;
  lastCueAt?: number;
}

export interface FormFeedback {
  quality: FormQuality;
  cue: string;
  detail: string;
  angleDeg?: number;
  reps: number;
  phase: FormState['phase'];
  repCompleted: boolean;
}

/** Standard MediaPipe Pose 33-landmark indices. */
export const POSE_IDX = {
  leftShoulder: 11,
  rightShoulder: 12,
  leftElbow: 13,
  rightElbow: 14,
  leftWrist: 15,
  rightWrist: 16,
  leftHip: 23,
  rightHip: 24,
  leftKnee: 25,
  rightKnee: 26,
  leftAnkle: 27,
  rightAnkle: 28,
} as const;

export const SKELETON_CONNECTIONS: [number, number][] = [
  [POSE_IDX.leftShoulder, POSE_IDX.rightShoulder],
  [POSE_IDX.leftShoulder, POSE_IDX.leftElbow],
  [POSE_IDX.leftElbow, POSE_IDX.leftWrist],
  [POSE_IDX.rightShoulder, POSE_IDX.rightElbow],
  [POSE_IDX.rightElbow, POSE_IDX.rightWrist],
  [POSE_IDX.leftShoulder, POSE_IDX.leftHip],
  [POSE_IDX.rightShoulder, POSE_IDX.rightHip],
  [POSE_IDX.leftHip, POSE_IDX.rightHip],
  [POSE_IDX.leftHip, POSE_IDX.leftKnee],
  [POSE_IDX.leftKnee, POSE_IDX.leftAnkle],
  [POSE_IDX.rightHip, POSE_IDX.rightKnee],
  [POSE_IDX.rightKnee, POSE_IDX.rightAnkle],
];

export function getFormModeForExercise(exerciseId?: string): ExerciseFormMode {
  switch (exerciseId) {
    case 'bodyweight-squats':
    case 'dumbbell-goblet-squat':
      return 'squat';
    case 'incline-pushups':
    case 'tempo-pushups':
      return 'pushup';
    case 'reverse-lunges':
      return 'lunge';
    case 'forearm-plank':
      return 'plank';
    case 'gentle-neck-shoulder-rolls':
    case 'easy-wall-angels':
    case 'band-pull-apart':
    case 'dumbbell-bent-row':
      return 'upper-mobility';
    default:
      return 'general';
  }
}

/**
 * Returns the angle at vertex `b` in degrees [0, 180].
 */
export function computeAngle(
  a: PoseLandmark,
  b: PoseLandmark,
  c: PoseLandmark,
): number {
  const abx = a.x - b.x;
  const aby = a.y - b.y;
  const cbx = c.x - b.x;
  const cby = c.y - b.y;
  const dot = abx * cbx + aby * cby;
  const magA = Math.hypot(abx, aby);
  const magC = Math.hypot(cbx, cby);
  if (magA === 0 || magC === 0) return 180;
  const cos = Math.max(-1, Math.min(1, dot / (magA * magC)));
  return (Math.acos(cos) * 180) / Math.PI;
}

function isVisible(lm?: PoseLandmark, threshold = 0.45): lm is PoseLandmark {
  if (!lm) return false;
  return lm.visibility === undefined ? true : lm.visibility >= threshold;
}

function pickBestSide(
  landmarks: PoseLandmark[],
  leftIds: number[],
  rightIds: number[],
): 'left' | 'right' | null {
  const leftVis = leftIds.reduce(
    (s, i) => s + (landmarks[i]?.visibility ?? 0.6),
    0,
  );
  const rightVis = rightIds.reduce(
    (s, i) => s + (landmarks[i]?.visibility ?? 0.6),
    0,
  );
  const leftOk = leftIds.every((i) => isVisible(landmarks[i]));
  const rightOk = rightIds.every((i) => isVisible(landmarks[i]));
  if (leftOk && rightOk) return leftVis >= rightVis ? 'left' : 'right';
  if (leftOk) return 'left';
  if (rightOk) return 'right';
  return null;
}

/**
 * Pure, deterministic pose analyzer providing gentle, accurate live cues
 * and repetition counts without recording or transmitting video.
 */
export function analyzePoseFrame(
  mode: ExerciseFormMode,
  landmarks: PoseLandmark[],
  prevState: FormState,
): { feedback: FormFeedback; nextState: FormState } {
  if (!landmarks || landmarks.length < 29) {
    return {
      feedback: {
        quality: 'framing',
        cue: 'Step back so your body fits in frame',
        detail: 'Good lighting helps the on-device guide track your joints.',
        reps: prevState.reps,
        phase: prevState.phase,
        repCompleted: false,
      },
      nextState: prevState,
    };
  }

  if (mode === 'squat' || mode === 'lunge') {
    const side = pickBestSide(
      landmarks,
      [POSE_IDX.leftShoulder, POSE_IDX.leftHip, POSE_IDX.leftKnee, POSE_IDX.leftAnkle],
      [POSE_IDX.rightShoulder, POSE_IDX.rightHip, POSE_IDX.rightKnee, POSE_IDX.rightAnkle],
    );
    if (!side) {
      return {
        feedback: {
          quality: 'framing',
          cue: 'Show your hips, knees, and ankles',
          detail: 'Stand slightly back at a soft diagonal for clear tracking.',
          reps: prevState.reps,
          phase: prevState.phase,
          repCompleted: false,
        },
        nextState: prevState,
      };
    }
    const sh = landmarks[side === 'left' ? POSE_IDX.leftShoulder : POSE_IDX.rightShoulder];
    const hip = landmarks[side === 'left' ? POSE_IDX.leftHip : POSE_IDX.rightHip];
    const knee = landmarks[side === 'left' ? POSE_IDX.leftKnee : POSE_IDX.rightKnee];
    const ankle = landmarks[side === 'left' ? POSE_IDX.leftAnkle : POSE_IDX.rightAnkle];

    const kneeAngle = Math.round(computeAngle(hip, knee, ankle));
    const torsoAngle = Math.round(
      computeAngle(sh, hip, { x: hip.x, y: hip.y - 0.3 }),
    );
    const leaningForward = torsoAngle > 45;

    let phase = prevState.phase;
    let reps = prevState.reps;
    let repCompleted = false;

    if (kneeAngle < 120 && prevState.phase !== 'down') {
      phase = 'down';
    } else if (kneeAngle > 155 && prevState.phase === 'down') {
      phase = 'up';
      reps += 1;
      repCompleted = true;
    }

    if (repCompleted) {
      return {
        feedback: {
          quality: 'good',
          cue: mode === 'squat' ? 'Smooth rep — stand tall' : 'Balanced rep — switch sides',
          detail: `Knee angle returned to ${kneeAngle}°. Keep your pace unhurried.`,
          angleDeg: kneeAngle,
          reps,
          phase,
          repCompleted,
        },
        nextState: { ...prevState, phase, reps },
      };
    }

    if (leaningForward) {
      return {
        feedback: {
          quality: 'adjust',
          cue: 'Lift your chest softly',
          detail: 'Keep your gaze forward and weight balanced across your whole foot.',
          angleDeg: kneeAngle,
          reps,
          phase,
          repCompleted,
        },
        nextState: { ...prevState, phase, reps },
      };
    }

    if (kneeAngle <= 115) {
      return {
        feedback: {
          quality: 'good',
          cue: 'Great depth — press up steadily',
          detail: `Knee bend around ${kneeAngle}° with a calm spine.`,
          angleDeg: kneeAngle,
          reps,
          phase,
          repCompleted,
        },
        nextState: { ...prevState, phase, reps },
      };
    }

    return {
      feedback: {
        quality: 'good',
        cue:
          mode === 'squat'
            ? 'Lower gently as if sitting back'
            : 'Lower your back knee softly',
        detail: `Current knee angle: ${kneeAngle}°. Only go as deep as feels comfortable.`,
        angleDeg: kneeAngle,
        reps,
        phase,
        repCompleted,
      },
      nextState: { ...prevState, phase, reps },
    };
  }

  if (mode === 'pushup') {
    const side = pickBestSide(
      landmarks,
      [POSE_IDX.leftShoulder, POSE_IDX.leftElbow, POSE_IDX.leftWrist, POSE_IDX.leftHip, POSE_IDX.leftAnkle],
      [POSE_IDX.rightShoulder, POSE_IDX.rightElbow, POSE_IDX.rightWrist, POSE_IDX.rightHip, POSE_IDX.rightAnkle],
    );
    if (!side) {
      return {
        feedback: {
          quality: 'framing',
          cue: 'Place your phone to the side',
          detail: 'Keep shoulders, elbows, and hips visible for push-up cues.',
          reps: prevState.reps,
          phase: prevState.phase,
          repCompleted: false,
        },
        nextState: prevState,
      };
    }
    const sh = landmarks[side === 'left' ? POSE_IDX.leftShoulder : POSE_IDX.rightShoulder];
    const el = landmarks[side === 'left' ? POSE_IDX.leftElbow : POSE_IDX.rightElbow];
    const wr = landmarks[side === 'left' ? POSE_IDX.leftWrist : POSE_IDX.rightWrist];
    const hip = landmarks[side === 'left' ? POSE_IDX.leftHip : POSE_IDX.rightHip];
    const ankle = landmarks[side === 'left' ? POSE_IDX.leftAnkle : POSE_IDX.rightAnkle];

    const elbowAngle = Math.round(computeAngle(sh, el, wr));
    const bodyLine = Math.round(computeAngle(sh, hip, ankle));

    let phase = prevState.phase;
    let reps = prevState.reps;
    let repCompleted = false;

    if (elbowAngle < 108 && prevState.phase !== 'down') {
      phase = 'down';
    } else if (elbowAngle > 152 && prevState.phase === 'down') {
      phase = 'up';
      reps += 1;
      repCompleted = true;
    }

    if (bodyLine < 152) {
      return {
        feedback: {
          quality: 'adjust',
          cue: 'Steady your hips into one line',
          detail: 'Gently engage your core so your lower back stays supported.',
          angleDeg: elbowAngle,
          reps,
          phase,
          repCompleted,
        },
        nextState: { ...prevState, phase, reps },
      };
    }

    if (repCompleted) {
      return {
        feedback: {
          quality: 'good',
          cue: 'Clean push-up — steady breath',
          detail: `Strong alignment (${bodyLine}° body line).`,
          angleDeg: elbowAngle,
          reps,
          phase,
          repCompleted,
        },
        nextState: { ...prevState, phase, reps },
      };
    }

    return {
      feedback: {
        quality: 'good',
        cue:
          elbowAngle <= 110
            ? 'Good depth — press back smoothly'
            : 'Lower your chest with control',
        detail: `Elbow angle: ${elbowAngle}° · Body line: ${bodyLine}°`,
        angleDeg: elbowAngle,
        reps,
        phase,
        repCompleted,
      },
      nextState: { ...prevState, phase, reps },
    };
  }

  if (mode === 'plank') {
    const side = pickBestSide(
      landmarks,
      [POSE_IDX.leftShoulder, POSE_IDX.leftHip, POSE_IDX.leftAnkle],
      [POSE_IDX.rightShoulder, POSE_IDX.rightHip, POSE_IDX.rightAnkle],
    );
    if (!side) {
      return {
        feedback: {
          quality: 'framing',
          cue: 'Show your full side profile',
          detail: 'Angle your phone slightly back so shoulders to ankles are visible.',
          reps: prevState.reps,
          phase: 'hold',
          repCompleted: false,
        },
        nextState: { ...prevState, phase: 'hold' },
      };
    }
    const sh = landmarks[side === 'left' ? POSE_IDX.leftShoulder : POSE_IDX.rightShoulder];
    const hip = landmarks[side === 'left' ? POSE_IDX.leftHip : POSE_IDX.rightHip];
    const ankle = landmarks[side === 'left' ? POSE_IDX.leftAnkle : POSE_IDX.rightAnkle];
    const lineAngle = Math.round(computeAngle(sh, hip, ankle));
    const expectedMidY = (sh.y + ankle.y) / 2;
    const hipsHigh = hip.y < expectedMidY - 0.06;
    const hipsLow = hip.y > expectedMidY + 0.06;

    if (lineAngle < 158 && hipsHigh) {
      return {
        feedback: {
          quality: 'adjust',
          cue: 'Lower hips slightly into line',
          detail: `Current body line: ${lineAngle}°. Breathe calmly.`,
          angleDeg: lineAngle,
          reps: prevState.reps,
          phase: 'hold',
          repCompleted: false,
        },
        nextState: { ...prevState, phase: 'hold' },
      };
    }

    if (lineAngle < 158 && hipsLow) {
      return {
        feedback: {
          quality: 'adjust',
          cue: 'Lift hips gently to support your back',
          detail: 'Drop knees to the mat anytime for a calmer hold.',
          angleDeg: lineAngle,
          reps: prevState.reps,
          phase: 'hold',
          repCompleted: false,
        },
        nextState: { ...prevState, phase: 'hold' },
      };
    }

    return {
      feedback: {
        quality: 'good',
        cue: 'Steady plank line — keep breathing',
        detail: `Shoulder-to-ankle alignment: ${lineAngle}°.`,
        angleDeg: lineAngle,
        reps: prevState.reps,
        phase: 'hold',
        repCompleted: false,
      },
      nextState: { ...prevState, phase: 'hold' },
    };
  }

  // Upper mobility / general posture mode
  const lSh = landmarks[POSE_IDX.leftShoulder];
  const rSh = landmarks[POSE_IDX.rightShoulder];
  if (!isVisible(lSh) || !isVisible(rSh)) {
    return {
      feedback: {
        quality: 'framing',
        cue: 'Center your shoulders in frame',
        detail: 'Step back a little so both shoulders sit comfortably in view.',
        reps: prevState.reps,
        phase: prevState.phase,
        repCompleted: false,
      },
      nextState: prevState,
    };
  }

  const levelDiff = Math.abs(lSh.y - rSh.y);
  if (levelDiff > 0.07) {
    return {
      feedback: {
        quality: 'adjust',
        cue: 'Level both shoulders gently',
        detail: 'Unclench your neck and move within a pain-free range.',
        reps: prevState.reps,
        phase: prevState.phase,
        repCompleted: false,
      },
      nextState: prevState,
    };
  }

  return {
    feedback: {
      quality: 'good',
      cue:
        mode === 'upper-mobility'
          ? 'Balanced shoulders — move smoothly'
          : 'Great framing — steady, comfortable pace',
      detail: 'Exhale through effort and pause if anything pinches.',
      reps: prevState.reps,
      phase: prevState.phase,
      repCompleted: false,
    },
    nextState: prevState,
  };
}
