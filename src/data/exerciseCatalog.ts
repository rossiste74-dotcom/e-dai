import ex01 from '../assets/exercises/ex_01_push_ups.jpg';
import ex02 from '../assets/exercises/ex_02_squat_jumps.jpg';
import ex03 from '../assets/exercises/ex_03_lunges.jpg';
import ex04 from '../assets/exercises/ex_04_plank_hold.jpg';
import ex05 from '../assets/exercises/ex_05_mountain_climbers.jpg';
import ex06 from '../assets/exercises/ex_06_crunches.jpg';
import ex07 from '../assets/exercises/ex_07_high_knees.jpg';
import ex08 from '../assets/exercises/ex_08_air_squats.jpg';
import ex09 from '../assets/exercises/ex_09_burpees.jpg';
import ex10 from '../assets/exercises/ex_10_tricep_dips.jpg';
import ex11 from '../assets/exercises/ex_11_plank_shoulder_taps.jpg';
import ex12 from '../assets/exercises/ex_12_bear_crawl.jpg';
import ex13 from '../assets/exercises/ex_13_side_plank.jpg';
import ex14 from '../assets/exercises/ex_14_leg_raises.jpg';
import ex15 from '../assets/exercises/ex_15_russian_twists.jpg';
import ex16 from '../assets/exercises/ex_16_jump_lunges.jpg';
import ex17 from '../assets/exercises/ex_17_v_ups.jpg';
import ex18 from '../assets/exercises/ex_18_superman_hold.jpg';
import ex19 from '../assets/exercises/ex_19_plank_jacks.jpg';
import ex20 from '../assets/exercises/ex_20_sit_ups.jpg';
import ex21 from '../assets/exercises/ex_21_plank_up_down.jpg';
import ex22 from '../assets/exercises/ex_22_pike_push_ups.jpg';
import ex23 from '../assets/exercises/ex_23_decline_push_ups.jpg';
import ex24 from '../assets/exercises/ex_24_jumping_jacks.jpg';
import ex25 from '../assets/exercises/ex_25_diamond_push_ups.jpg';
import ex26 from '../assets/exercises/ex_26_pistol_squats.jpg';
import ex27 from '../assets/exercises/ex_27_walkout.jpg';
import ex28 from '../assets/exercises/ex_28_spider_lunges.jpg';
import ex29 from '../assets/exercises/ex_29_knee_to_elbow_plank.jpg';
import ex30 from '../assets/exercises/ex_30_bulgarian_split_squats.jpg';
import ex31 from '../assets/exercises/ex_31_wall_sit.jpg';
import ex32 from '../assets/exercises/ex_32_glute_bridge.jpg';
import ex33 from '../assets/exercises/ex_33_single_leg_rdl.jpg';
import ex34 from '../assets/exercises/ex_34_calf_raises.jpg';
import ex35 from '../assets/exercises/ex_35_skater_jumps.jpg';
import ex36 from '../assets/exercises/ex_36_bicycle_crunches.jpg';
import ex37 from '../assets/exercises/ex_37_bird_dog.jpg';
import ex38 from '../assets/exercises/ex_38_taichi_commencing.jpg';
import ex39 from '../assets/exercises/ex_39_taichi_parting_mane.jpg';
import ex40 from '../assets/exercises/ex_40_taichi_wave_hands.jpg';
import ex41 from '../assets/exercises/ex_41_taichi_single_whip.jpg';
import ex42 from '../assets/exercises/ex_42_taichi_golden_rooster.jpg';
import ex43 from '../assets/exercises/ex_43_taichi_brush_knee.jpg';
import ex44 from '../assets/exercises/ex_44_taichi_white_crane.jpg';
import ex45 from '../assets/exercises/ex_45_taichi_repulse_monkey.jpg';
import ex46 from '../assets/exercises/ex_47_taichi_seated_sky.jpg';
import ex47 from '../assets/exercises/ex_48_taichi_seated_clouds.jpg';
import ex48 from '../assets/exercises/ex_48_scapular_pushups.jpg';
import ex49 from '../assets/exercises/ex_49_hollow_body_hold.jpg';
import ex50 from '../assets/exercises/ex_50_cat_cow_flow.jpg';
import ex51 from '../assets/exercises/ex_51_worlds_greatest_stretch.jpg';
import ex52 from '../assets/exercises/ex_52_dead_bug.jpg';
import ex53 from '../assets/exercises/ex_53_hip_90_90_switches.jpg';
import ex54 from '../assets/exercises/ex_54_broad_jumps.jpg';
import ex55 from '../assets/exercises/ex_55_lunge_knee_drive.jpg';
import ex56 from '../assets/exercises/ex_56_arch_body_hold.jpg';
import gym01ChestPress from '../assets/exercises/gym_01_chest_press.jpg';
import gym02LegPress from '../assets/exercises/gym_02_leg_press.jpg';
import gym03ShoulderPress from '../assets/exercises/gym_03_shoulder_press.jpg';
import gym04CablePushdown from '../assets/exercises/gym_04_cable_pushdown.jpg';
import gym05PallofCable from '../assets/exercises/gym_05_pallof_cable.jpg';
import gym06AbCrunch from '../assets/exercises/gym_06_ab_crunch.jpg';
import gym07HipThrust from '../assets/exercises/gym_07_hip_thrust.jpg';
import gym08LegCurl from '../assets/exercises/gym_08_leg_curl.jpg';
import gym09CalfMachine from '../assets/exercises/gym_09_calf_machine.jpg';
import gym10LegExtension from '../assets/exercises/gym_10_leg_extension.jpg';
import gym11Hyperextension from '../assets/exercises/gym_11_hyperextension.jpg';
import gym13Woodchopper from '../assets/exercises/gym_13_woodchopper.jpg';

import type { EquipmentMode } from '../types/domain';
import type { DrylandExercise, ExerciseVariant, ExerciseVariantKey, MuscleGroup } from '../types/training';

export function resolveExerciseVariant(
  ex: DrylandExercise,
  mode: EquipmentMode,
): ExerciseVariant {
  const key: ExerciseVariantKey = mode === 'tai_chi' ? 'bodyweight' : mode;
  return ex.variants[key] ?? ex.variants.bodyweight;
}

const GYM_IMAGE_BY_EXERCISE_ID: Record<string, string> = {
  // Petto & Spinta
  bw_01_push_ups: gym01ChestPress,
  bw_23_decline_push_ups: gym01ChestPress,
  // Spalle
  bw_22_pike_push_ups: gym03ShoulderPress,
  // Tricipiti / Cavi
  bw_10_tricep_dips: gym04CablePushdown,
  bw_25_diamond_push_ups: gym04CablePushdown,
  // Leg Press 45° / Unilaterale
  bw_02_squat_jumps: gym02LegPress,
  bw_03_lunges: gym02LegPress,
  bw_26_pistol_squats: gym02LegPress,
  bw_30_bulgarian_split_squats: gym02LegPress,
  // Leg Extension
  bw_08_air_squats: gym10LegExtension,
  bw_31_wall_sit: gym10LegExtension,
  // Hip Thrust & Leg Curl & Hyperextension (Catena Posteriore)
  bw_09_burpees: gym07HipThrust,
  bw_16_jump_lunges: gym07HipThrust,
  bw_32_glute_bridge: gym07HipThrust,
  bw_33_single_leg_rdl: gym08LegCurl,
  bw_18_superman_hold: gym11Hyperextension,
  // Standing Calf Machine / Polpacci & Caviglie
  bw_07_high_knees: gym09CalfMachine,
  bw_19_plank_jacks: gym09CalfMachine,
  bw_24_jumping_jacks: gym09CalfMachine,
  bw_34_calf_raises: gym09CalfMachine,
  bw_35_skater_jumps: gym09CalfMachine,
  // Abdominal Crunch Machine
  bw_05_mountain_climbers: gym06AbCrunch,
  bw_06_crunches: gym06AbCrunch,
  bw_14_leg_raises: gym06AbCrunch,
  bw_17_v_ups: gym06AbCrunch,
  bw_20_sit_ups: gym06AbCrunch,
  // Cable Woodchopper / Obliqui & Rotazione
  bw_13_side_plank: gym13Woodchopper,
  bw_15_russian_twists: gym13Woodchopper,
  bw_29_knee_to_elbow_plank: gym13Woodchopper,
  bw_36_bicycle_crunches: gym13Woodchopper,
  // Cable Pallof Press / Anti-Rotazione & Cavi Mobilità
  bw_04_plank_hold: gym05PallofCable,
  bw_11_plank_shoulder_taps: gym05PallofCable,
  bw_12_bear_crawl: gym05PallofCable,
  bw_21_plank_up_down: gym05PallofCable,
  bw_27_walkout: gym05PallofCable,
  bw_28_spider_lunges: gym05PallofCable,
  bw_37_bird_dog: gym05PallofCable,
};

export function resolveExerciseImage(
  ex: DrylandExercise,
  mode: EquipmentMode,
): string {
  if (mode === 'full_gym_machines') {
    return ex.variants.full_gym_machines.image ?? GYM_IMAGE_BY_EXERCISE_ID[ex.id] ?? ex.image;
  }
  const variant = resolveExerciseVariant(ex, mode);
  return variant.image ?? ex.image;
}

export const MUSCLE_GROUP_LABELS: Record<MuscleGroup, string> = {
  quads: 'Quadricipiti',
  posterior_chain: 'Catena Posteriore',
  calves: 'Polpacci & Caviglie',
  core_antirotation: 'Core & Anti-Rotazione',
  upper_posture: 'Parte Alta & Postura',
  mobility: 'Mobilità',
};

export const EXERCISE_CATALOG: DrylandExercise[] = [
  {
    id: 'bw_01_push_ups',
    cardNumber: 1,
    image: ex01,
    muscleGroup: 'upper_posture',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 15,
    restSeconds: 45,
    benefitTip: 'Stabilità scapolare e resistenza della parte alta per mantenere una postura solida.',
    variants: {
      bodyweight: { name: 'Push-Ups', cues: 'Corpo in linea, gomiti a 45°, petto vicino al pavimento.', repsLabel: '3×15' },
      home_weights_bands: { name: 'Push-Ups con Banda/Manubri', cues: 'Fascia elastica sulle scapole o manubri come maniglie.', repsLabel: '3×12' },
      full_gym_machines: { name: 'Chest Press Machine', cues: 'Controllo eccentrico 2s, scapole addotte.', repsLabel: '3×12' },
    },
  },
  {
    id: 'bw_02_squat_jumps',
    cardNumber: 2,
    image: ex02,
    muscleGroup: 'quads',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 12,
    restSeconds: 60,
    benefitTip: 'Potenza esplosiva degli arti inferiori per scatti, rilanci e falcata reattiva.',
    variants: {
      bodyweight: { name: 'Squat Jumps', cues: 'Scendi in squat controllato e spingi in alto, atterraggio morbido.', repsLabel: '3×12' },
      home_weights_bands: { name: 'Goblet Squat Dinamico', cues: 'Manubrio al petto, risalita esplosiva sulle punte.', repsLabel: '3×12' },
      full_gym_machines: { name: 'Leg Press 45° Esplosiva', cues: 'Fase concentrica rapida senza bloccare le ginocchia.', repsLabel: '3×10' },
    },
  },
  {
    id: 'bw_03_lunges',
    cardNumber: 3,
    image: ex03,
    muscleGroup: 'quads',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 20,
    restSeconds: 45,
    benefitTip: 'Forza unilaterale e stabilità del ginocchio su ogni appoggio o spinta.',
    variants: {
      bodyweight: { name: 'Lunges (Affondi Alternati)', cues: 'Passo ampio, busto eretto, ginocchio posteriore sfiora terra.', repsLabel: '3×10/gamba' },
      home_weights_bands: { name: 'Affondi con 2 Manubri', cues: 'Manubri lungo i fianchi, spinta decisa dal tallone anteriore.', repsLabel: '3×10/gamba' },
      full_gym_machines: { name: 'Leg Press Monopodalica', cues: 'Piede centrato sulla pedana, controllo totale.', repsLabel: '3×10/gamba' },
    },
  },
  {
    id: 'bw_04_plank_hold',
    cardNumber: 4,
    image: ex04,
    muscleGroup: 'core_antirotation',
    executionMode: 'timed',
    isIsometric: true,
    sets: 3,
    repsOrSeconds: 45,
    restSeconds: 30,
    benefitTip: 'Trasmissione efficiente della forza tra parte inferiore e superiore senza sovraccarico lombare.',
    variants: {
      bodyweight: { name: 'Plank Hold', cues: 'Gomiti sotto le spalle, glutei e addome contratti, bacino neutro.', repsLabel: '3×45s' },
      home_weights_bands: { name: 'Plank con Peso/Pull-Through', cues: 'Sposta lentamente un manubrio da un lato all’altro senza ruotare il bacino.', repsLabel: '3×40s' },
      full_gym_machines: { name: 'Pallof Press Isometrico', cues: 'Cavo laterale all’altezza dello sterno, braccia tese resistendo alla rotazione.', repsLabel: '3×40s' },
    },
  },
  {
    id: 'bw_05_mountain_climbers',
    cardNumber: 5,
    image: ex05,
    muscleGroup: 'core_antirotation',
    executionMode: 'timed',
    sets: 3,
    repsOrSeconds: 40,
    restSeconds: 30,
    benefitTip: 'Stabilità dinamica del core e richiamo rapido dei flessori dell’anca.',
    variants: {
      bodyweight: { name: 'Mountain Climbers', cues: 'Spalle sopra i polsi, ginocchia veloci verso il petto, schiena piatta.', repsLabel: '3×40s' },
      home_weights_bands: { name: 'Mountain Climbers Mini-Band', cues: 'Mini-band intorno ai piedi per resistenza sui flessori.', repsLabel: '3×35s' },
      full_gym_machines: { name: 'Crunch Inverso Cavi Bassi', cues: 'Cavigliere al cavo basso, richiama le ginocchia controllando il ritorno.', repsLabel: '3×15' },
    },
  },
  {
    id: 'bw_06_crunches',
    cardNumber: 6,
    image: ex06,
    muscleGroup: 'core_antirotation',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 18,
    restSeconds: 30,
    benefitTip: 'Controllo della parete addominale anteriore e supporto respiratorio sotto sforzo.',
    variants: {
      bodyweight: { name: 'Crunches', cues: 'Solleva le scapole espirando, mento lontano dallo sterno.', repsLabel: '3×18' },
      home_weights_bands: { name: 'Crunch con Disco/Manubrio', cues: 'Sovraccarico sul petto, movimento fluido e controllato.', repsLabel: '3×15' },
      full_gym_machines: { name: 'Abdominal Crunch Machine', cues: 'Flessione del tronco lenta con pausa 1s in contrazione.', repsLabel: '3×15' },
    },
  },
  {
    id: 'bw_07_high_knees',
    cardNumber: 7,
    image: ex07,
    muscleGroup: 'calves',
    executionMode: 'timed',
    sets: 3,
    repsOrSeconds: 40,
    restSeconds: 30,
    benefitTip: 'Frequenza di passo, reattività della caviglia e picco aerobico.',
    variants: {
      bodyweight: { name: 'High Knees', cues: 'Ginocchia all’altezza del bacino, appoggio reattivo sull’avampiede.', repsLabel: '3×40s' },
      home_weights_bands: { name: 'Calf Raise & Marcia Alta', cues: 'Alterna spinte sui polpacci e skip controllato con manubri leggeri.', repsLabel: '3×40s' },
      full_gym_machines: { name: 'Standing Calf Machine', cues: 'Estensione completa e discesa lenta.', repsLabel: '3×18' },
    },
  },
  {
    id: 'bw_08_air_squats',
    cardNumber: 8,
    image: ex08,
    muscleGroup: 'quads',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 18,
    restSeconds: 45,
    benefitTip: 'Base di forza resistente per quadricipiti e glutei.',
    variants: {
      bodyweight: { name: 'Air Squats', cues: 'Piedi larghezza spalle, ginocchia in linea con le punte, schiena neutra.', repsLabel: '3×18' },
      home_weights_bands: { name: 'Squat con Manubri/Banda', cues: 'Manubri sulle spalle o fascia elastica sotto i piedi.', repsLabel: '3×15' },
      full_gym_machines: { name: 'Hack Squat / Leg Extension', cues: 'ROM completo e controllo nella discesa.', repsLabel: '3×12' },
    },
  },
  {
    id: 'bw_09_burpees',
    cardNumber: 9,
    image: ex09,
    muscleGroup: 'posterior_chain',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 10,
    restSeconds: 60,
    benefitTip: 'Condizionamento metabolico total-body e tolleranza ai cambi di ritmo.',
    variants: {
      bodyweight: { name: 'Burpees', cues: 'Scendi in plank, piegamento opzionale, salto verticale controllato.', repsLabel: '3×10' },
      home_weights_bands: { name: 'Devil Press / Stacco+Spinta', cues: 'Due manubri da terra fino sopra la testa in un movimento fluido.', repsLabel: '3×10' },
      full_gym_machines: { name: 'Vogatore / Hip Thrust', cues: 'Spinta potente di gambe e catena posteriore.', repsLabel: '3×12' },
    },
  },
  {
    id: 'bw_10_tricep_dips',
    cardNumber: 10,
    image: ex10,
    muscleGroup: 'upper_posture',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 12,
    restSeconds: 45,
    benefitTip: 'Resistenza di braccia e cingolo scapolare nei lunghi sforzi.',
    variants: {
      bodyweight: { name: 'Tricep Dips', cues: 'Mani su panca o sedia stabile, gomiti stretti indietro.', repsLabel: '3×12' },
      home_weights_bands: { name: 'Estensioni Tricipiti Manubrio', cues: 'Manubrio sopra la testa, gomiti fermi e stretti.', repsLabel: '3×12' },
      full_gym_machines: { name: 'Pushdown Cavi Corda', cues: 'Apri la corda in basso mantenendo le spalle basse.', repsLabel: '3×14' },
    },
  },
  {
    id: 'bw_11_plank_shoulder_taps',
    cardNumber: 11,
    image: ex11,
    muscleGroup: 'upper_posture',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 12,
    restSeconds: 40,
    benefitTip: 'Anti-rotazione del tronco e stabilità delle spalle in appoggio.',
    variants: {
      bodyweight: { name: 'Plank Shoulder Taps', cues: 'Tocca la spalla opposta senza oscillare con i fianchi.', repsLabel: '3×12' },
      home_weights_bands: { name: 'Renegade Row Alternato', cues: 'Plank su manubri, tira un manubrio al fianco mantenendo il bacino fermo.', repsLabel: '3×10' },
      full_gym_machines: { name: 'Face Pull ai Cavi', cues: 'Tira la corda verso la fronte aprendo i gomiti.', repsLabel: '3×15' },
    },
  },
  {
    id: 'bw_12_bear_crawl',
    cardNumber: 12,
    image: ex12,
    muscleGroup: 'mobility',
    executionMode: 'timed',
    sets: 3,
    repsOrSeconds: 40,
    restSeconds: 30,
    benefitTip: 'Coordinazione crociata, mobilità di anche e spalle, attivazione del core.',
    variants: {
      bodyweight: { name: 'Bear Crawl', cues: 'Ginocchia a 2 cm da terra, avanza mano e piede opposti.', repsLabel: '3×40s' },
      home_weights_bands: { name: 'Monster Walk con Banda', cues: 'Mini-band alle caviglie, passi laterali e diagonali controllati.', repsLabel: '3×40s' },
      full_gym_machines: { name: 'Mobilità Dinamica Cavo Basso', cues: 'Trazioni leggere diagonali con rotazione toracica.', repsLabel: '3×40s' },
    },
  },
  {
    id: 'bw_13_side_plank',
    cardNumber: 13,
    image: ex13,
    muscleGroup: 'core_antirotation',
    executionMode: 'timed',
    isIsometric: true,
    sets: 3,
    repsOrSeconds: 40,
    restSeconds: 30,
    benefitTip: 'Stabilità laterale del bacino (medio gluteo e obliqui) per prevenire oscillazioni.',
    variants: {
      bodyweight: { name: 'Side Plank Hold', cues: 'Gomito sotto la spalla, linea retta testa-bacino-piedi (20s/lato).', repsLabel: '3×40s' },
      home_weights_bands: { name: 'Side Plank con Manubrio', cues: 'Manubrio leggero sul fianco superiore o braccio teso in alto.', repsLabel: '3×35s' },
      full_gym_machines: { name: 'Side Hold / Woodchopper', cues: 'Trazione obliqua al cavo con bacino stabile.', repsLabel: '3×12/lato' },
    },
  },
  {
    id: 'bw_14_leg_raises',
    cardNumber: 14,
    image: ex14,
    muscleGroup: 'core_antirotation',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 14,
    restSeconds: 40,
    benefitTip: 'Controllo del tratto lombare e forza degli addominali bassi.',
    variants: {
      bodyweight: { name: 'Leg Raises', cues: 'Schiena aderente al tappetino, scendi lentamente senza inarcare.', repsLabel: '3×14' },
      home_weights_bands: { name: 'Leg Raises con Cavigliere', cues: 'Carico leggero alle caviglie, controllo eccentrico 3s.', repsLabel: '3×12' },
      full_gym_machines: { name: 'Sollevamento Gambe Sbarra', cues: 'Evita slanci, porta le ginocchia o punte verso l’alto.', repsLabel: '3×12' },
    },
  },
  {
    id: 'bw_15_russian_twists',
    cardNumber: 15,
    image: ex15,
    muscleGroup: 'core_antirotation',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 20,
    restSeconds: 30,
    benefitTip: 'Forza rotazionale e controllo degli obliqui nei cambi di direzione.',
    variants: {
      bodyweight: { name: 'Russian Twists', cues: 'Busto inclinato a 45°, ruota il torace controllando il respiro.', repsLabel: '3×20' },
      home_weights_bands: { name: 'Russian Twists con Manubrio', cues: 'Manubrio o kettlebell vicino al centro del corpo.', repsLabel: '3×18' },
      full_gym_machines: { name: 'Torso Rotation Machine', cues: 'Rotazione controllata senza slanci.', repsLabel: '3×15/lato' },
    },
  },
  {
    id: 'bw_16_jump_lunges',
    cardNumber: 16,
    image: ex16,
    muscleGroup: 'posterior_chain',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 10,
    restSeconds: 60,
    benefitTip: 'Potenza elastica e reattività muscolare su glutei e femorali.',
    variants: {
      bodyweight: { name: 'Jump Lunges', cues: 'Cambia gamba in volo atterrando morbido e stabile.', repsLabel: '3×10' },
      home_weights_bands: { name: 'Split Squat Bulgaro Manubri', cues: 'Piede posteriore su rialzo, spinta verticale controllata.', repsLabel: '3×10/gamba' },
      full_gym_machines: { name: 'Leg Curl & Hip Thrust', cues: 'Alterna flessione femorali e spinta bacino.', repsLabel: '3×12' },
    },
  },
  {
    id: 'bw_17_v_ups',
    cardNumber: 17,
    image: ex17,
    muscleGroup: 'core_antirotation',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 12,
    restSeconds: 45,
    benefitTip: 'Coordinazione completa della catena anteriore del core.',
    variants: {
      bodyweight: { name: 'V-Ups', cues: 'Chiudi contemporaneamente busto e gambe formando una V.', repsLabel: '3×12' },
      home_weights_bands: { name: 'V-Ups con Manubrio', cues: 'Tieni un peso leggero tra le mani verso le punte dei piedi.', repsLabel: '3×10' },
      full_gym_machines: { name: 'Crunch al Cavo Alto', cues: 'In ginocchio, fletti la colonna mantenendo i fianchi fermi.', repsLabel: '3×15' },
    },
  },
  {
    id: 'bw_18_superman_hold',
    cardNumber: 18,
    image: ex18,
    muscleGroup: 'posterior_chain',
    executionMode: 'timed',
    isIsometric: true,
    sets: 3,
    repsOrSeconds: 30,
    restSeconds: 30,
    benefitTip: 'Protezione degli erettori spinali e catena posteriore per lunghe ore di attività.',
    variants: {
      bodyweight: { name: 'Superman Hold', cues: 'Solleva braccia e gambe da prono, sguardo al pavimento.', repsLabel: '3×30s' },
      home_weights_bands: { name: 'Stacco Rumeno 2 Manubri', cues: 'Cerniera d’anca, schiena neutra, tensione sui femorali.', repsLabel: '3×12' },
      full_gym_machines: { name: 'Hyperextension 45°', cues: 'Sali fino all’allineamento neutro senza iperestendere.', repsLabel: '3×15' },
    },
  },
  {
    id: 'bw_19_plank_jacks',
    cardNumber: 19,
    image: ex19,
    muscleGroup: 'calves',
    executionMode: 'timed',
    sets: 3,
    repsOrSeconds: 40,
    restSeconds: 30,
    benefitTip: 'Reattività elastica dei piedi e tenuta isometrica del core.',
    variants: {
      bodyweight: { name: 'Plank Jacks', cues: 'Apri e chiudi i piedi con saltelli rapidi tenendo il bacino fermo.', repsLabel: '3×40s' },
      home_weights_bands: { name: 'Plank Jacks Mini-Band', cues: 'Mini-band alle caviglie per attivare medio gluteo.', repsLabel: '3×35s' },
      full_gym_machines: { name: 'Abductor & Calf Press', cues: 'Spinte laterali e polpacci controllati.', repsLabel: '3×15' },
    },
  },
  {
    id: 'bw_20_sit_ups',
    cardNumber: 20,
    image: ex20,
    muscleGroup: 'mobility',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 18,
    restSeconds: 35,
    benefitTip: 'Resistenza addominale dinamica e mobilità della colonna in flessione.',
    variants: {
      bodyweight: { name: 'Sit-Ups', cues: 'Sali in modo fluido senza strappare il collo, discesa controllata.', repsLabel: '3×18' },
      home_weights_bands: { name: 'Sit-Up con Peso al Petto', cues: 'Disco o manubrio al petto, movimento uniforme.', repsLabel: '3×15' },
      full_gym_machines: { name: 'Panca Inclinata Sit-Up', cues: 'Controllo totale in discesa.', repsLabel: '3×15' },
    },
  },
  {
    id: 'bw_21_plank_up_down',
    cardNumber: 21,
    image: ex21,
    muscleGroup: 'core_antirotation',
    executionMode: 'timed',
    sets: 3,
    repsOrSeconds: 40,
    restSeconds: 35,
    benefitTip: 'Stabilità scapolare e resistenza anti-rotazione di braccia e core.',
    variants: {
      bodyweight: { name: 'Plank Up-Down', cues: 'Passa da avambracci a mani alternando il braccio guida.', repsLabel: '3×40s' },
      home_weights_bands: { name: 'Plank Up-Down con Banda', cues: 'Banda leggera ai polsi per maggiore attivazione spalle.', repsLabel: '3×35s' },
      full_gym_machines: { name: 'Pallof Press Dinamico', cues: 'Estendi e richiama le braccia al cavo laterale.', repsLabel: '3×12/lato' },
    },
  },
  {
    id: 'bw_22_pike_push_ups',
    cardNumber: 22,
    image: ex22,
    muscleGroup: 'upper_posture',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 10,
    restSeconds: 45,
    benefitTip: 'Forza dei deltoidi e stabilità cervicale-scapolare.',
    variants: {
      bodyweight: { name: 'Pike Push-Ups', cues: 'Bacino alto a V rovesciata, porta la testa avanti tra le mani.', repsLabel: '3×10' },
      home_weights_bands: { name: 'Military Press Manubri', cues: 'Spingi i manubri sopra la testa mantenendo il core attivo.', repsLabel: '3×10' },
      full_gym_machines: { name: 'Shoulder Press Machine', cues: 'Spinta verticale fluida senza alzare le spalle.', repsLabel: '3×12' },
    },
  },
  {
    id: 'bw_23_decline_push_ups',
    cardNumber: 23,
    image: ex23,
    muscleGroup: 'upper_posture',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 12,
    restSeconds: 45,
    benefitTip: 'Sovraccarico progressivo sulla parte alta e tenuta del tronco.',
    variants: {
      bodyweight: { name: 'Decline Push-Ups', cues: 'Piedi su rialzo, corpo teso, discesa controllata.', repsLabel: '3×12' },
      home_weights_bands: { name: 'Spinte Panca Inclinata', cues: 'Manubri a 30°, traiettoria convergente.', repsLabel: '3×12' },
      full_gym_machines: { name: 'Incline Chest Press', cues: 'Fase eccentrica lenta e spinta decisa.', repsLabel: '3×12' },
    },
  },
  {
    id: 'bw_24_jumping_jacks',
    cardNumber: 24,
    image: ex24,
    muscleGroup: 'calves',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 20,
    restSeconds: 30,
    benefitTip: 'Attivazione cardiovascolare, coordinazione e riscaldamento caviglie.',
    variants: {
      bodyweight: { name: 'Jumping Jacks', cues: 'Ritmo regolare, braccia complete sopra la testa, atterraggio leggero.', repsLabel: '3×20' },
      home_weights_bands: { name: 'Jumping Jacks Mini-Band', cues: 'Mini-band alle caviglie per attivazione abduttori.', repsLabel: '3×20' },
      full_gym_machines: { name: 'Ellittica / Skip Pedana', cues: 'Cadenza vivace e costante.', repsLabel: '3×45s' },
    },
  },
  {
    id: 'bw_25_diamond_push_ups',
    cardNumber: 25,
    image: ex25,
    muscleGroup: 'upper_posture',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 15,
    restSeconds: 45,
    benefitTip: 'Forza di tricipiti e pettorali interni per stabilità di spinta.',
    variants: {
      bodyweight: { name: 'Diamond Push-Ups', cues: 'Pollici e indici vicini a diamante, gomiti aderenti.', repsLabel: '3×15' },
      home_weights_bands: { name: 'French Press / Spinte Strette', cues: 'Manubri uniti al petto, estensione controllata.', repsLabel: '3×12' },
      full_gym_machines: { name: 'Dip Machine / Pushdown', cues: 'Spalle depresse, spinta completa.', repsLabel: '3×12' },
    },
  },
  {
    id: 'bw_26_pistol_squats',
    cardNumber: 26,
    image: ex26,
    muscleGroup: 'quads',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 10,
    restSeconds: 60,
    benefitTip: 'Massima forza unilaterale, equilibrio e controllo articolare di anca e ginocchio.',
    variants: {
      bodyweight: { name: 'Pistol Squats', cues: 'Scendi su una gamba tenendo l’altra tesa avanti (5/gamba).', repsLabel: '3×10' },
      home_weights_bands: { name: 'Pistol Squat Assistito', cues: 'Usa un supporto o manubrio contrappeso avanti.', repsLabel: '3×10' },
      full_gym_machines: { name: 'Leg Press Monopodalica', cues: 'Spinta potente su singolo arto.', repsLabel: '3×10/gamba' },
    },
  },
  {
    id: 'bw_27_walkout',
    cardNumber: 27,
    image: ex27,
    muscleGroup: 'mobility',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 10,
    restSeconds: 30,
    benefitTip: 'Allungamento attivo della catena posteriore e attivazione spalle/core.',
    variants: {
      bodyweight: { name: 'Walkout', cues: 'Cammina con le mani avanti fino a plank, poi rientra lentamente.', repsLabel: '3×10' },
      home_weights_bands: { name: 'Inchworm Walkout', cues: 'Aggiungi una pausa di 2s in plank esteso.', repsLabel: '3×10' },
      full_gym_machines: { name: 'Rollout / TRX Fallout', cues: 'Estensione controllata mantenendo il bacino in retroversione.', repsLabel: '3×12' },
    },
  },
  {
    id: 'bw_28_spider_lunges',
    cardNumber: 28,
    image: ex28,
    muscleGroup: 'mobility',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 10,
    restSeconds: 30,
    benefitTip: 'Sblocco profondo dei flessori dell’anca e mobilità toracica.',
    variants: {
      bodyweight: { name: 'Spider Lunges', cues: 'Da plank porta un piede esterno alla mano e apri il petto.', repsLabel: '3×10' },
      home_weights_bands: { name: "World's Greatest Stretch", cues: 'Rotazione toracica lenta con pausa respiratoria.', repsLabel: '3×10' },
      full_gym_machines: { name: 'Mobilità Anca Pedana', cues: 'Affondo profondo assistito con apertura torace.', repsLabel: '3×10' },
    },
  },
  {
    id: 'bw_29_knee_to_elbow_plank',
    cardNumber: 29,
    image: ex29,
    muscleGroup: 'core_antirotation',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 20,
    restSeconds: 35,
    benefitTip: 'Obliqui, flessori dell’anca e tenuta del bacino in dinamica.',
    variants: {
      bodyweight: { name: 'Knee-to-Elbow Plank', cues: 'Porta il ginocchio verso il gomito esterno restando in plank.', repsLabel: '3×20' },
      home_weights_bands: { name: 'Side Plank Crunch Banda', cues: 'Mini-band ai piedi per resistenza controllata.', repsLabel: '3×16' },
      full_gym_machines: { name: 'Crunch Laterale ai Cavi', cues: 'Flessione laterale controllata al cavo alto.', repsLabel: '3×15/lato' },
    },
  },
  {
    id: 'bw_30_bulgarian_split_squats',
    cardNumber: 30,
    image: ex30,
    muscleGroup: 'quads',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 16,
    restSeconds: 60,
    benefitTip: 'Re degli esercizi unilaterali per forza di spinta su quadricipiti e glutei.',
    variants: {
      bodyweight: { name: 'Bulgarian Split Squats', cues: 'Collo del piede posteriore su rialzo, scendi verticale (8/gamba).', repsLabel: '3×16' },
      home_weights_bands: { name: 'Bulgarian Split Squat Manubri', cues: 'Due manubri lungo i fianchi, busto leggermente inclinato.', repsLabel: '3×14' },
      full_gym_machines: { name: 'Single-Leg Press / Multipower', cues: 'Carico progressivo con massima stabilità.', repsLabel: '3×10/gamba' },
    },
  },
  {
    id: 'bw_31_wall_sit',
    cardNumber: 31,
    image: ex31,
    muscleGroup: 'quads',
    executionMode: 'timed',
    isIsometric: true,
    sets: 3,
    repsOrSeconds: 45,
    restSeconds: 45,
    benefitTip: 'Tolleranza all’acido lattico e resistenza isometrica dei quadricipiti.',
    variants: {
      bodyweight: { name: 'Wall Sit', cues: 'Schiena al muro, ginocchia a 90°, peso distribuito sui talloni.', repsLabel: '3×45s' },
      home_weights_bands: { name: 'Wall Sit con Sovraccarico', cues: 'Manubrio o disco appoggiato sulle cosce.', repsLabel: '3×40s' },
      full_gym_machines: { name: 'Leg Extension Isometria 60°', cues: 'Mantieni la posizione a 60° respirando regolarmente.', repsLabel: '3×40s' },
    },
  },
  {
    id: 'bw_32_glute_bridge',
    cardNumber: 32,
    image: ex32,
    muscleGroup: 'posterior_chain',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 15,
    restSeconds: 40,
    benefitTip: 'Attivazione potente dei glutei e decompressione lombare.',
    variants: {
      bodyweight: { name: 'Glute Bridge', cues: 'Spingi dai talloni, strizza i glutei in alto 1s senza iperestendere.', repsLabel: '3×15' },
      home_weights_bands: { name: 'Hip Thrust / Ponte Elastico', cues: 'Mini-band sopra le ginocchia e manubrio sul bacino.', repsLabel: '3×15' },
      full_gym_machines: { name: 'Hip Thrust Bilanciere', cues: 'Spinta potente con pausa in chiusura.', repsLabel: '3×12' },
    },
  },
  {
    id: 'bw_33_single_leg_rdl',
    cardNumber: 33,
    image: ex33,
    muscleGroup: 'posterior_chain',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 16,
    restSeconds: 45,
    benefitTip: 'Forza eccentrica dei femorali, equilibrio propriocettivo e prevenzione infortuni.',
    variants: {
      bodyweight: { name: 'Single-Leg RDL', cues: 'Cerniera d’anca su una gamba, bacino parallelo al pavimento (8/gamba).', repsLabel: '3×16' },
      home_weights_bands: { name: 'Stacco Monopodalico KB', cues: 'Kettlebell nella mano opposta alla gamba d’appoggio.', repsLabel: '3×14' },
      full_gym_machines: { name: 'Lying Leg Curl Unilaterale', cues: 'Fase eccentrica lenta 3s per gamba.', repsLabel: '3×12/gamba' },
    },
  },
  {
    id: 'bw_34_calf_raises',
    cardNumber: 34,
    image: ex34,
    muscleGroup: 'calves',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 20,
    restSeconds: 30,
    benefitTip: 'Stabilità della caviglia e protezione del tendine d’Achille in corsa e bici.',
    variants: {
      bodyweight: { name: 'Calf Raises', cues: 'Sali completamente sulle punte, pausa 1s, scendi lentamente.', repsLabel: '3×20' },
      home_weights_bands: { name: 'Single-Leg Calf Raise', cues: 'Su gradino con manubrio in mano.', repsLabel: '3×15/gamba' },
      full_gym_machines: { name: 'Standing/Seated Calf Machine', cues: 'Escursione completa senza rimbalzi.', repsLabel: '3×18' },
    },
  },
  {
    id: 'bw_35_skater_jumps',
    cardNumber: 35,
    image: ex35,
    muscleGroup: 'calves',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 20,
    restSeconds: 45,
    benefitTip: 'Stabilità laterale di caviglia, ginocchio e medio gluteo.',
    variants: {
      bodyweight: { name: 'Skater Jumps', cues: 'Balzi laterali controllati stabilizzando 1s ad ogni atterraggio.', repsLabel: '3×20' },
      home_weights_bands: { name: 'Skater Bounds Elastico', cues: 'Mini-band sopra le ginocchia per spinta laterale.', repsLabel: '3×16' },
      full_gym_machines: { name: 'Abductor / Cable Lateral Walk', cues: 'Passi laterali controllati contro resistenza.', repsLabel: '3×16' },
    },
  },
  {
    id: 'bw_36_bicycle_crunches',
    cardNumber: 36,
    image: ex36,
    muscleGroup: 'core_antirotation',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 24,
    restSeconds: 30,
    benefitTip: 'Coordinazione obliqui e controllo del bacino in alternanza arti inferiori.',
    variants: {
      bodyweight: { name: 'Bicycle Crunches', cues: 'Porta la spalla verso il ginocchio opposto con ritmo controllato.', repsLabel: '3×24' },
      home_weights_bands: { name: 'Dead Bug Elastico', cues: 'Schiena piatta a terra, estendi braccio e gamba opposti.', repsLabel: '3×20' },
      full_gym_machines: { name: 'Cable Woodchopper', cues: 'Rotazione diagonale controllata al cavo.', repsLabel: '3×14/lato' },
    },
  },
  {
    id: 'bw_37_bird_dog',
    cardNumber: 37,
    image: ex37,
    muscleGroup: 'core_antirotation',
    executionMode: 'reps',
    sets: 3,
    repsOrSeconds: 16,
    restSeconds: 30,
    benefitTip: 'Stabilità profonda lombare e coordinazione anti-rotazione.',
    variants: {
      bodyweight: { name: 'Bird-Dog', cues: 'In quadrupedia estendi braccio e gamba opposti senza muovere il bacino.', repsLabel: '3×16' },
      home_weights_bands: { name: 'Bird-Dog Mini-Band', cues: 'Elastico tra mano e piede opposti per tensione continua.', repsLabel: '3×14' },
      full_gym_machines: { name: 'Anti-Rotation Cable Bird-Dog', cues: 'Trazione leggera al cavo basso durante l’estensione.', repsLabel: '3×12/lato' },
    },
  },
  {
    id: 'bw_38_taichi_commencing',
    cardNumber: 38,
    image: ex38,
    muscleGroup: 'mobility',
    executionMode: 'timed',
    sets: 3,
    repsOrSeconds: 60,
    restSeconds: 15,
    benefitTip: 'Allineamento posturale, respirazione diaframmatica e radicamento mentale.',
    variants: {
      bodyweight: { name: 'Tai-Chi Opening (Apertura)', cues: 'Inspira sollevando dolcemente le braccia fino alle spalle, espira scendendo con ginocchia morbide.', repsLabel: '3×60s' },
      home_weights_bands: { name: 'Tai-Chi Opening con Polsiere', cues: 'Movimento lentissimo e fluido controllando le scapole.', repsLabel: '3×45s' },
      full_gym_machines: { name: 'Tai-Chi Opening & Mobilità', cues: 'Esegui a corpo libero concentrandoti sul ritmo respiratorio.', repsLabel: '3×60s' },
    },
  },
  {
    id: 'bw_39_taichi_parting_mane',
    cardNumber: 39,
    image: ex39,
    muscleGroup: 'mobility',
    executionMode: 'timed',
    sets: 3,
    repsOrSeconds: 60,
    restSeconds: 15,
    benefitTip: 'Trasferimento del peso fluido, mobilità d’anca e coordinazione crociata.',
    variants: {
      bodyweight: { name: 'Parting Wild Horse (Criniera)', cues: 'Passo arco ampio, trasferisci il peso avanti aprendo un braccio in diagonale e l’altro verso il fianco.', repsLabel: '3×60s' },
      home_weights_bands: { name: 'Parting Wild Horse Lento', cues: 'Mantieni 3s di pausa nella posizione finale ad ogni lato.', repsLabel: '3×50s' },
      full_gym_machines: { name: 'Parting Wild Horse Flow', cues: 'Alterna destra e sinistra senza mai irrigidire le spalle.', repsLabel: '3×60s' },
    },
  },
  {
    id: 'bw_40_taichi_wave_hands',
    cardNumber: 40,
    image: ex40,
    muscleGroup: 'core_antirotation',
    executionMode: 'timed',
    sets: 3,
    repsOrSeconds: 60,
    restSeconds: 15,
    benefitTip: 'Rotazione fluida della colonna toracica e stabilità del bacino in posizione bassa.',
    variants: {
      bodyweight: { name: 'Cloud Hands (Mani come Nuvole)', cues: 'Posizione ampia e morbida, ruota il busto guidando le mani in cerchi continui davanti a viso e addome.', repsLabel: '3×60s' },
      home_weights_bands: { name: 'Cloud Hands con Palla Leggera', cues: 'Immagina di ruotare una sfera d’energia con controllo continuo.', repsLabel: '3×50s' },
      full_gym_machines: { name: 'Cloud Hands Flow', cues: 'Sguardo segue la mano superiore, bacino sempre livellato.', repsLabel: '3×60s' },
    },
  },
  {
    id: 'bw_41_taichi_single_whip',
    cardNumber: 41,
    image: ex41,
    muscleGroup: 'quads',
    executionMode: 'timed',
    sets: 3,
    repsOrSeconds: 50,
    restSeconds: 15,
    benefitTip: 'Forza resistente isometrica sulle gambe, apertura del torace e propriocezione.',
    variants: {
      bodyweight: { name: 'Single Whip (Frusta Singola)', cues: 'Passo arco laterale, palmo anteriore spinge morbido, mano posteriore a becco di gru.', repsLabel: '3×50s' },
      home_weights_bands: { name: 'Single Whip Profondo', cues: 'Abbassa leggermente il baricentro mantenendo il busto eretto.', repsLabel: '3×45s' },
      full_gym_machines: { name: 'Single Whip Flow', cues: 'Alterna entrambi i lati con transizioni lente.', repsLabel: '3×50s' },
    },
  },
  {
    id: 'bw_42_taichi_golden_rooster',
    cardNumber: 42,
    image: ex42,
    muscleGroup: 'calves',
    executionMode: 'timed',
    isIsometric: true,
    sets: 3,
    repsOrSeconds: 45,
    restSeconds: 15,
    benefitTip: 'Equilibrio monopodalico, stabilità di caviglia/ginocchio e calma neuromuscolare.',
    variants: {
      bodyweight: { name: 'Golden Rooster (Gallo d’Oro)', cues: 'In equilibrio su una gamba morbida, solleva l’altro ginocchio e il braccio corrispondente verso l’alto.', repsLabel: '3×45s' },
      home_weights_bands: { name: 'Golden Rooster Occhi Socchiusi', cues: 'Mantieni 20s per gamba radicando tutto il piede a terra.', repsLabel: '3×40s' },
      full_gym_machines: { name: 'Golden Rooster Balance', cues: 'Transizione controllata da sinistra a destra senza oscillare.', repsLabel: '3×45s' },
    },
  },
  {
    id: 'bw_43_taichi_brush_knee',
    cardNumber: 43,
    image: ex43,
    muscleGroup: 'posterior_chain',
    executionMode: 'timed',
    sets: 3,
    repsOrSeconds: 60,
    restSeconds: 15,
    benefitTip: 'Coordinazione bacino-spalle, elasticità della catena posteriore e controllo della spinta.',
    variants: {
      bodyweight: { name: 'Brush Knee & Push (Spazzola Ginocchio)', cues: 'Passo arco avanti: una mano sfiora il ginocchio anteriore mentre l’altra spinge fluida davanti alla spalla.', repsLabel: '3×60s' },
      home_weights_bands: { name: 'Brush Knee & Push Lento', cues: 'Sincronizza la spinta del palmo con l’espirazione profonda.', repsLabel: '3×50s' },
      full_gym_machines: { name: 'Brush Knee Flow', cues: 'Avanza alternando destra e sinistra con passo morbido.', repsLabel: '3×60s' },
    },
  },
  {
    id: 'bw_44_taichi_white_crane',
    cardNumber: 44,
    image: ex44,
    muscleGroup: 'mobility',
    executionMode: 'timed',
    sets: 3,
    repsOrSeconds: 50,
    restSeconds: 15,
    benefitTip: 'Apertura toracica, leggerezza sull’appoggio anteriore ed equilibrio posturale.',
    variants: {
      bodyweight: { name: 'White Crane Wings (Gru Bianca)', cues: 'Peso sulla gamba posteriore morbida, punta anteriore leggera, un braccio sale sopra la fronte e l’altro scende al fianco.', repsLabel: '3×50s' },
      home_weights_bands: { name: 'White Crane Lento', cues: 'Mantieni il respiro calmo aprendo il petto senza alzare le spalle.', repsLabel: '3×45s' },
      full_gym_machines: { name: 'White Crane Balance', cues: 'Alterna entrambi i lati con transizioni lente.', repsLabel: '3×50s' },
    },
  },
  {
    id: 'bw_45_taichi_repulse_monkey',
    cardNumber: 45,
    image: ex45,
    muscleGroup: 'upper_posture',
    executionMode: 'timed',
    sets: 3,
    repsOrSeconds: 55,
    restSeconds: 15,
    benefitTip: 'Mobilità delle spalle, coordinazione indietro e scarico della tensione cervicale.',
    variants: {
      bodyweight: { name: 'Repulse Monkey (Respingi Scimmia)', cues: 'Arretra con passo fluido spostando il peso dietro, una mano spinge avanti e l’altra apre indietro con palmo in alto.', repsLabel: '3×55s' },
      home_weights_bands: { name: 'Repulse Monkey Controllato', cues: 'Segui con lo sguardo la mano che apre indietro mantenendo il busto eretto.', repsLabel: '3×50s' },
      full_gym_machines: { name: 'Repulse Monkey Flow', cues: 'Movimento alternato continuo e silenzioso.', repsLabel: '3×55s' },
    },
  },
  {
    id: 'bw_46_taichi_seated_sky',
    cardNumber: 46,
    image: ex46,
    muscleGroup: 'mobility',
    executionMode: 'timed',
    sets: 3,
    repsOrSeconds: 60,
    restSeconds: 15,
    benefitTip: 'Tai-Chi da seduto: decomprime la colonna vertebrale e amplia la capacità respiratoria.',
    variants: {
      bodyweight: { name: 'Seated Holding Sky (Seduto · Sostieni il Cielo)', cues: 'Seduto eretto con piedi ben piantati a terra, inspira sollevando le braccia sopra la testa con palmi verso l’alto.', repsLabel: '3×60s' },
      home_weights_bands: { name: 'Seated Holding Sky Lento', cues: 'Trattieni 2s in alto allungando dolcemente la schiena, poi scendi espirando.', repsLabel: '3×50s' },
      full_gym_machines: { name: 'Seated Holding Sky Reset', cues: 'Perfetto da seduto per scaricare schiena e spalle.', repsLabel: '3×60s' },
    },
  },
  {
    id: 'bw_47_taichi_seated_clouds',
    cardNumber: 47,
    image: ex47,
    muscleGroup: 'core_antirotation',
    executionMode: 'timed',
    sets: 3,
    repsOrSeconds: 60,
    restSeconds: 15,
    benefitTip: 'Tai-Chi da seduto: mobilizza la colonna toracica, rilassa le spalle e calma lo stress SNA.',
    variants: {
      bodyweight: { name: 'Seated Cloud Hands (Seduto · Mani come Nuvole)', cues: 'Seduto eretto sulla sedia, ruota dolcemente il busto guidando le mani in cerchi fluidi davanti a viso e addome.', repsLabel: '3×60s' },
      home_weights_bands: { name: 'Seated Cloud Hands Lento', cues: 'Bacino stabile sulla sedia, movimento continuo sincronizzato al respiro.', repsLabel: '3×50s' },
      full_gym_machines: { name: 'Seated Cloud Hands Reset', cues: 'Ideale in pausa o nei giorni di recupero.', repsLabel: '3×60s' },
    },
  },
  {
    id: 'bw_48_scapular_pushups',
    cardNumber: 48,
    image: ex48,
    muscleGroup: 'upper_posture',
    executionMode: 'reps',
    sets: 4,
    repsOrSeconds: 12,
    restSeconds: 30,
    benefitTip: 'Rinforza il dentato anteriore e la stabilità scapolare proteggendo le spalle da sovraccarichi.',
    variants: {
      bodyweight: { name: 'Scapular Push-Ups', cues: 'In plank alto a braccia completamente tese, avvicina e allontana le scapole senza piegare i gomiti.', repsLabel: '4×12' },
      home_weights_bands: { name: 'Banded Scapular Push-Ups', cues: 'Fascia elastica attorno alla schiena per maggiore attivazione in protrazione.', repsLabel: '4×12' },
      full_gym_machines: { name: 'Cable Serratus Punch', cues: 'Ai cavi in piedi spingi in protrazione scapolare pura.', repsLabel: '4×15' },
    },
  },
  {
    id: 'bw_49_hollow_body_hold',
    cardNumber: 49,
    image: ex49,
    muscleGroup: 'core_antirotation',
    executionMode: 'timed',
    isIsometric: true,
    sets: 4,
    repsOrSeconds: 35,
    restSeconds: 30,
    benefitTip: 'Isometria fondamentale del calisthenics: crea una leva rigida dal bacino alle spalle.',
    variants: {
      bodyweight: { name: 'Hollow Body Hold', cues: 'Supino, schiaccia la zona lombare a terra, solleva scapole, braccia tese dietro e gambe basse unite.', repsLabel: '4×35s' },
      home_weights_bands: { name: 'Tuck Hollow Hold', cues: 'Raccogli leggermente un ginocchio se la zona lombare tende a staccarsi dal pavimento.', repsLabel: '4×35s' },
      full_gym_machines: { name: 'Hollow Hold Progression', cues: 'Mantieni respirazione costante con bacino in retroversione.', repsLabel: '4×40s' },
    },
  },
  {
    id: 'bw_50_cat_cow_flow',
    cardNumber: 50,
    image: ex50,
    muscleGroup: 'mobility',
    executionMode: 'timed',
    sets: 3,
    repsOrSeconds: 45,
    restSeconds: 15,
    benefitTip: 'Mobilizza ogni vertebra della colonna e decomprime il tratto lombare e cervicale.',
    variants: {
      bodyweight: { name: 'Cat-Cow Spine Flow', cues: 'In quadrupedia alterna flessione (gobba espirando) ed estensione dolce (inspirando) segmento per segmento.', repsLabel: '3×45s' },
      home_weights_bands: { name: 'Cat-Cow Segmentale', cues: 'Inizia il movimento dal bacino fino alla testa in modo lento e fluido.', repsLabel: '3×45s' },
      full_gym_machines: { name: 'Spine Mobility Flow', cues: 'Ottimo come riscaldamento o defaticamento post-seduta.', repsLabel: '3×45s' },
    },
  },
  {
    id: 'bw_51_worlds_greatest_stretch',
    cardNumber: 51,
    image: ex51,
    muscleGroup: 'mobility',
    executionMode: 'timed',
    sets: 3,
    repsOrSeconds: 45,
    restSeconds: 15,
    benefitTip: 'Sblocca simultaneamente flessori dell’anca, femorali, caviglie e rotazione toracica.',
    variants: {
      bodyweight: { name: 'World’s Greatest Stretch', cues: 'Affondo profondo con mano interna a terra, ruota il busto aprendo il braccio opposto verso il soffitto.', repsLabel: '3×45s' },
      home_weights_bands: { name: 'World’s Greatest Stretch Lento', cues: 'Tieni 3 secondi in apertura toracica espirando profondamente, poi cambia lato.', repsLabel: '3×45s' },
      full_gym_machines: { name: 'Thoracic & Hip Opener', cues: 'Alterna destra e sinistra con transizioni fluide.', repsLabel: '3×45s' },
    },
  },
  {
    id: 'bw_52_dead_bug',
    cardNumber: 52,
    image: ex52,
    muscleGroup: 'core_antirotation',
    executionMode: 'timed',
    sets: 3,
    repsOrSeconds: 40,
    restSeconds: 15,
    benefitTip: 'Controllo profondo del trasverso dell’addome e protezione lombare a impatto zero.',
    variants: {
      bodyweight: { name: 'Dead Bug', cues: 'Supino con schiena incollata a terra: distendi lentamente braccio e gamba opposti espirando, poi inverti.', repsLabel: '3×40s' },
      home_weights_bands: { name: 'Banded Dead Bug', cues: 'Tieni una banda in tensione tra mani e ginocchia per attivare il core profondo.', repsLabel: '3×40s' },
      full_gym_machines: { name: 'Dead Bug Controllato', cues: 'Zero inarcamento lombare per tutta la durata del blocco.', repsLabel: '3×40s' },
    },
  },
  {
    id: 'bw_53_hip_90_90_switches',
    cardNumber: 53,
    image: ex53,
    muscleGroup: 'mobility',
    executionMode: 'timed',
    sets: 3,
    repsOrSeconds: 45,
    restSeconds: 15,
    benefitTip: 'Migliora rotazione interna ed esterna delle anche: fondamentale per corsa, bici e longevità articolare.',
    variants: {
      bodyweight: { name: '90/90 Hip Switches', cues: 'Seduto con entrambe le ginocchia a 90°, ruota le anche da un lato all’altro tenendo il busto eretto.', repsLabel: '3×45s' },
      home_weights_bands: { name: '90/90 Senza Mani', cues: 'Esegui la transizione senza appoggiare le mani a terra per massimo controllo attivo.', repsLabel: '3×45s' },
      full_gym_machines: { name: '90/90 Hip Mobility', cues: 'Perfetto come snack di mobilità dopo ore seduto.', repsLabel: '3×45s' },
    },
  },
  {
    id: 'bw_54_broad_jumps',
    cardNumber: 54,
    image: ex54,
    muscleGroup: 'quads',
    executionMode: 'reps',
    sets: 4,
    repsOrSeconds: 10,
    restSeconds: 30,
    benefitTip: 'Potenza elastica orizzontale e condizionamento stile gara ibrida (Hyrox / functional race).',
    variants: {
      bodyweight: { name: 'Broad Jumps', cues: 'Carica le anche spingendo le braccia indietro, salta in lungo avanti e atterra morbido in mezzo squat.', repsLabel: '4×10' },
      home_weights_bands: { name: 'Broad Jump + Passo Indietro', cues: 'Atterraggio silenzioso e controllato, torna indietro con passo rapido.', repsLabel: '4×10' },
      full_gym_machines: { name: 'Explosive Squat Press', cues: 'Spinta esplosiva su Leg Press o salto in lungo su tappeto.', repsLabel: '4×10' },
    },
  },
  {
    id: 'bw_55_lunge_knee_drive',
    cardNumber: 55,
    image: ex55,
    muscleGroup: 'posterior_chain',
    executionMode: 'reps',
    sets: 4,
    repsOrSeconds: 12,
    restSeconds: 20,
    benefitTip: 'Forza unilaterale esplosiva di glutei e quadricipiti con transfert diretto su corsa e gare ibride.',
    variants: {
      bodyweight: { name: 'Reverse Lunge Knee Drive', cues: 'Affondo indietro controllato, poi spingi esplosivamente verso l’alto portando il ginocchio al petto.', repsLabel: '4×12/lato' },
      home_weights_bands: { name: 'Lunge Knee Drive con Hop', cues: 'Aggiungi un piccolo balzo sul piede di appoggio nella fase di spinta.', repsLabel: '4×12/lato' },
      full_gym_machines: { name: 'Step-Up Drive', cues: 'Spingi con decisione dal tallone mantenendo il bacino allineato.', repsLabel: '4×12/lato' },
    },
  },
  {
    id: 'bw_56_arch_body_hold',
    cardNumber: 56,
    image: ex56,
    muscleGroup: 'posterior_chain',
    executionMode: 'timed',
    isIsometric: true,
    sets: 4,
    repsOrSeconds: 35,
    restSeconds: 25,
    benefitTip: 'Controparte dorsale dell’Hollow Hold: rinforza erettori spinali, glutei e apertura delle spalle.',
    variants: {
      bodyweight: { name: 'Arch Body Hold', cues: 'Prono a terra, solleva contemporaneamente petto, braccia tese avanti e gambe unite tenendo i glutei contratti.', repsLabel: '4×35s' },
      home_weights_bands: { name: 'Arch Hold con Scapole Chiuse', cues: 'Tieni il collo neutro guardando il tappetino e respira regolarmente.', repsLabel: '4×35s' },
      full_gym_machines: { name: 'Arch Hold Isometrico', cues: 'Ottimo complemento dell’Hollow Body Hold nei giorni di recupero attivo.', repsLabel: '4×40s' },
    },
  },
];

export const EXERCISE_BY_ID: Record<string, DrylandExercise> = Object.fromEntries(
  EXERCISE_CATALOG.map((ex) => [ex.id, ex]),
);

export function getExerciseById(id: string): DrylandExercise | undefined {
  return EXERCISE_BY_ID[id];
}
