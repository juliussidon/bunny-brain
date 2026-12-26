import {
  ACESFilmicToneMapping, DirectionalLight, Group, HemisphereLight, PCFShadowMap, PerspectiveCamera, PMREMGenerator, Scene, Vector3, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { startLane } from '../../sim/run';
import type { Lang, Level, Step } from '../../sim/types';
import type { Shroom } from '../../train/learn';
import { onFrame, reducedMotion, THINK } from '../clock';
import type { Speaker } from '../sound/sound';
import { UI_TEXT } from '../texts';
import { contact } from './ground';
import { createLife, createPetals } from './life';
import { buildLand, disposeAll, type Land } from './models';
import { createProps } from './props';
import { createRabbit, type Mood } from './rabbit';
import { createShrooms } from './shrooms';
import { createSight } from './sight';
import { createSky } from './sky';
import { spotsOf } from './spots';

const VIEW = new Vector3(0.74, 0.74, 1).normalize(); // from where the camera looks at the land
const PARTY = 3.1; // seconds the camera stays with the winner
/** The little island behind the title: no carrot, no task. */
const STAGE: Level = { id: 3, title: { de: '', en: '' }, goal: { de: '', en: '' }, idea: { de: '', en: '' }, learned: { de: '', en: '' }, tips: [], rows: ['.....'], senses: [], actions: [] };

export function createWorld(el: HTMLElement, lang: Lang, sound: Pick<Speaker, 'play' | 'setPlace'>) {
  let playing: { duration: number; time: number; update?(k: number): void; end?(): void; done(): void } | null = null;
  let shrooms: ReturnType<typeof createShrooms> | null = null; // training level only
  let renderer: WebGLRenderer | null = null;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true }) /* the sky is a CSS gradient */;
  } catch {
    const p = document.createElement('p');
    p.className = 'no-webgl';
    p.textContent = UI_TEXT[lang].noWebgl;
    el.replaceChildren(p);
  }

  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 1, 0.1, 200);
  const sun = new DirectionalLight('#ffdcae', 3.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 5;
  const sky = new HemisphereLight('#e6f6ff', '#a59a86', 0.95);
  scene.add(sun, sun.target, sky);

  const back = new DirectionalLight('#8ff0e0', 1.1); // cool light from behind, lifts the rabbit off the background
  scene.add(back, back.target);
  const clouds = createSky();
  scene.add(clouds.group);

  const rabbit = createRabbit(), lane = new Group(); // the race moves the rabbits apart a little
  rabbit.group.add(contact([{ x: 0.02, y: 0, z: 0, w: 0.72, d: 0.66 }], 0.42)); // stays on the ground when the rabbit hops
  lane.add(rabbit.group);
  scene.add(lane);
  let rival: ReturnType<typeof createRabbit> | null = null, rivalMood: Mood = 'idle'; // the grey rabbit, race only
  let props: ReturnType<typeof createProps> | null = null;
  let hasStations = false; // does this level have stations?
  let land: Land | null = null, shownLevel: Level | null = null;
  let life: ReturnType<typeof createLife> | null = null;
  const petals = createPetals(), sight = createSight();
  scene.add(petals.mesh, sight.group);
  let mood: Mood = 'idle';
  let moodTime = 0;
  let seconds = 0;
  const still = reducedMotion();

  interface View { center: Vector3; distance: number }
  let view: View | null = null, goalView: View | null = null; // where the camera is, and where it is going
  let follow = false;                                          // stations: goes along with the rabbit during a run
  let close = false;                                           // near the rabbit instead of the whole island
  /** The camera looks at this box instead (title, winner); `lift` = height of the middle of the picture. */
  let special: { box: number[]; lift: number } | null = null, party = 0;
  const thought = document.createElement('div');
  thought.className = 'thought';
  thought.hidden = true;
  const hearts = document.createElement('div');
  hearts.className = 'hearts'; hearts.hidden = true; hearts.setAttribute('role', 'img');

  function aim({ center, distance }: View) {
    camera.position.copy(center).addScaledVector(VIEW, distance);
    camera.lookAt(center);
    camera.updateMatrixWorld();
  }
  /** Moves the camera back until everything important fits, whatever shape the panel has. */
  function frameView(): View {
    const [x0, x1, y1, z0, z1] = special ? special.box : follow ? [-1.5, 3, 1.7, -1.6, 1.1] : close ? [-1.1, 2.4, 2.3, -1.2, 1.3] : [-0.8, land!.length - 0.2, land!.top, land!.back + 0.15, land!.front - 0.15];
    const near0 = special || close || follow, corners = [x0, x1].flatMap((x) => [near0 ? -0.4 : -1.25, y1].flatMap((y) => [z0, z1].map((z) => new Vector3(x, y, z))));
    const center = new Vector3((x0 + x1) / 2, special ? special.lift : near0 ? 0.6 : 0, (z0 + z1) / 2 + 0.05);
    let near = 1, far = 150;
    for (let i = 0; i < 24; i++) {
      const distance = (near + far) / 2;
      aim({ center, distance });
      const fits = corners.every((c) => { const p = c.clone().project(camera); return p.z < 1 && Math.abs(p.x) < 0.97 && Math.abs(p.y) < 0.92; });
      if (fits) far = distance; else near = distance;
    }
    return { center, distance: (near + far) / 2 };
  }
  function fit() {
    const w = el.clientWidth, h = el.clientHeight;
    if (!renderer || !land || !w || !h) return;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    view = goalView = frameView();
    aim(view);
    clouds.place(camera, view.distance);
    renderer.render(scene, camera); // resizing clears the picture
  }
  function glide(dt: number) {
    if (!view || !goalView || (view === goalView && !follow)) return;
    if (follow && !special) goalView.center.x = Math.min(land!.length - 2.5, rabbit.group.position.x) + 0.75;
    const k = still ? 1 : 1 - Math.exp(-dt * (special || party ? 0.0032 : 0.005));
    view = { center: view.center.clone().lerp(goalView.center, k), distance: view.distance + (goalView.distance - view.distance) * k };
    if (!follow && Math.abs(view.distance - goalView.distance) < 0.01) view = goalView;
    aim(view);
  }
  function placeThought() {
    if (thought.hidden) return;
    const p = rabbit.group.position.clone().add(new Vector3(0, 1.75, 0)).project(camera);
    const w = el.clientWidth, h = el.clientHeight, half = thought.offsetWidth / 2 + 6;
    const x = renderer ? ((p.x + 1) / 2) * w : w / 2, y = renderer ? ((1 - p.y) / 2) * h : h / 2;
    thought.style.transform = `translate(${Math.min(w - half, Math.max(half, x))}px, ${Math.max(thought.offsetHeight + 4, y)}px) translate(-50%, -100%)`;
  }

  const stopFrames = onFrame((dt) => {
    seconds += dt / 1000;
    moodTime += dt / 1000;
    if (playing) {
      playing.time += dt;
      const { duration, time, update, end, done } = playing;
      if (update) update(Math.min(1, time / duration)); else rabbit.rest(mood, moodTime);
      if (time >= duration) { playing = null; end?.(); done(); }
    } else rabbit.rest(mood, still ? pose(mood) : moodTime);
    if (rival && !playing) rival.rest(rivalMood, still ? pose(rivalMood) : moodTime);
    land?.animate(still ? 0 : seconds, dt / 1000);
    clouds.animate(still ? 0 : seconds);
    if (!still) life?.animate(seconds, dt / 1000);
    petals.animate(dt / 1000);
    sight.animate(dt, still);
    if (special && party && (party -= dt / 1000) <= 0) { party = 0; look(null); }
    props?.animate(still ? 0 : seconds);
    glide(dt);
    placeThought();
    renderer?.render(scene, camera);
  });
  if (renderer) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    const studio = new PMREMGenerator(renderer);
    scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.16;
    studio.dispose();
    renderer.domElement.setAttribute('aria-hidden', 'true');
    el.replaceChildren(renderer.domElement);
  }
  const lens = document.createElement('div'); lens.className = 'lens'; // blurs the near and far edge like a photo of a model
  el.append(lens, thought, hearts);
  const observer = new ResizeObserver(fit);
  observer.observe(el);

  function setFollow(value: boolean) {
    if (follow === value || !land) return;
    follow = value;
    goalView = frameView();
    if (view) aim(view);
  }
  /** Without motion: one telling moment of each mood. */
  const pose = (m: Mood) => (m === 'idle' ? 0 : m === 'happy' ? 2 : m === 'greet' ? 1 : 0.9);
  function look(at: typeof special) {
    special = at;
    if (!land) return;
    goalView = frameView();
    if (view) aim(view);
  }
  function reset() {
    party = 0; petals.clear(); sight.clear(); life?.clear();
    if (special) look(null);
    setFollow(false);
    const done = playing?.done;
    playing = null;
    land?.setGoalVisible(true);
    land?.reset();
    shrooms?.clear();
    props?.reset();
    rivalMood = 'idle';
    if (rival) { rival.group.position.set(0, 0, 0); rival.rest('idle', 0); }
    mood = 'idle'; moodTime = 0;
    rabbit.group.position.set(0, 0, 0);
    rabbit.rest('idle', 0);
    done?.();
  }

  let beat = 0; // foot falls already heard in this step
  /** Dust where the paws land. */
  function dust(step: Step, p: number) {
    if (still || step.event === 'fell' || step.event === 'bumped' || step.hit || shownLevel?.lamps?.[step.toX]) return;
    const jumps = step.action === 'jump' && step.toX !== step.x, now = jumps ? (p > 0.86 ? 1 : 0) : Math.floor(p * 4);
    if (now <= beat) return;
    beat = now;
    if (jumps) life?.puff(rabbit.group.position, 7);
    else if (lastAt.distanceTo(rabbit.group.position) > 0.05) life?.puff(rabbit.group.position, 2);
    lastAt.copy(rabbit.group.position);
  }
  const lastAt = new Vector3();
  const heard = new Set<string>(); // in this step
  const once = (name: Parameters<Speaker['play']>[0], when: boolean) => { if (when && !heard.has(name)) { heard.add(name); sound.play(name); } };
  function listen(step: Step, p: number) {
    const wet = step.event === 'fell' && step.hit !== 'cliff';
    once('jump', step.action === 'jump' && ['jumped', 'fell', 'bumped', 'won', 'moved'].includes(step.event));
    once('crate', step.event === 'pushed');
    once('bump', step.event === 'bumped' && p > 0.42);
    if (hasStations && step.event !== 'won') {
      once('pick', step.action === 'pick' && p > 0.04);
      once('knock', step.action === 'knock' && p > 0.04);
      once('bell', step.action === 'ring' && p > 0.08);
      if (step.event !== 'mistake') { once('puff', step.action === 'hide' && p > 0.32); once('right', p > 0.45); } // with the tick
    }
    once('key', step.key === 'up' && p > 0.5);
    once('water', (wet && p > 0.68) || (!!step.crate?.sinks && p > 0.8));
    once('gate', step.toX > step.x && step.hit !== 'lock' && shownLevel?.rows[step.toLane]?.[step.toX] === 'L');
  }
  const kept = new Set<object>();
  /** three.js throws away the graphics card's programs with the last thing that used them, although the next level needs
      nearly the same ones. Preparing them again was most of the loading time, so each one counts as used for good. */
  function keepPrograms() { for (const p of renderer?.info.programs ?? []) if (!kept.has(p)) { kept.add(p); p.usedTimes++; } }
  function setLevel(level: Level) {
      keepPrograms();
      if (land) { scene.remove(land.group); disposeAll(land.group); }
      if (life) { scene.remove(life.group); disposeAll(life.group); }
      land = buildLand(level); shownLevel = level; special = null;
      // Where something has to shine, it is evening
      const evening = !!level.lamps || level.stations?.kind === 'doors' || !!level.gates;
      el.classList.toggle('evening', evening); clouds.evening(evening); clouds.vary(level === STAGE ? 0 : level.id);
      sun.color.set(evening ? '#ffb18a' : '#ffdcae'); sun.intensity = evening ? 1.55 : 3.6;
      sky.color.set(evening ? '#a9a4ee' : '#e6f6ff'); sky.groundColor.set(evening ? '#6d5a86' : '#a59a86'); sky.intensity = evening ? 1.15 : 0.95;
      sound.setPlace({ evening, river: level.edges?.left === 'stream' || level.edges?.right === 'stream' || level.rows.some((r) => /[So]/.test(r)) });
      scene.add(land.group);
      life = createLife(land, evening, level.id); life.group.visible = !still; scene.add(life.group);
      shrooms = level.senses.includes('size') ? createShrooms(land.group, level.senses.includes('ripe')) : null;
      props = createProps(land.group, level);
      rabbit.setStartLane(startLane(level));
      if (rival) { scene.remove(rival.group.parent!); disposeAll(rival.group); rival = null; }
      lane.position.z = 0;
      if (level.lab === 'race') {
        rival = createRabbit({ fur: '#8f98a8', light: '#c5ccd8', scarf: '#3f7bff' });
        rival.setStartLane(startLane(level));
        rival.group.add(contact([{ x: 0.02, y: 0, z: 0, w: 0.72, d: 0.66 }], 0.42));
        const other = new Group();
        other.position.z = -0.42; lane.position.z = 0.3;
        other.add(rival.group);
        scene.add(other);
      }
      const cx = (land.length - 1) / 2, reach = land.length / 2 + 2.5;
      sun.target.position.set(cx, 0, 0);
      sun.position.set(cx - 7, 8.5, 5);
      back.target.position.set(cx, 0, 0);
      back.position.set(cx + 4, 5, -8);
      Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.5, far: 30 });
      sun.shadow.camera.updateProjectionMatrix();
      close = follow = false; hasStations = !!level.stations;
      thought.hidden = true;
      reset();
      renderer?.compile(scene, camera); // new surfaces are prepared side by side instead of one after the other
      fit();
  }

  return {
    setLevel,
    /** Mochi waves from a small island; the upper part of the picture stays free for the words. */
    showTitle() {
      setLevel(STAGE);
      rabbit.group.position.set(2, 0, 0);
      mood = 'greet'; moodTime = 0;
      special = { box: [0.2, 3.8, 2.1, -1.6, 1.5], lift: 1.62 };
      fit();
    },
    /** What the senses of this step are about lights up. */
    notice(step: Step) { if (shownLevel) sight.show(spotsOf(shownLevel, step)); },
    /** The level is solved: petals, and the camera goes to the winner for a moment. */
    celebrate() {
      const at = rabbit.group.position;
      if (still) return;
      petals.burst(at);
      party = PARTY;
      look({ box: [at.x - 1.5, at.x + 1.3, at.y + 2.3, at.z - 1.3, at.z + 1.3], lift: at.y + 0.95 });
    },
    /** In the race both rabbits move at once; null = this one is already done. */
    playStep(step: Step | null, duration: number, other: Step | null = null): Promise<void> {
      heard.clear();
      if (step && land?.begin(step.t, step.x)) sound.play('gate');
      if (step && hasStations) setFollow(true);
      beat = 0; lastAt.copy(rabbit.group.position);
      const after = (s: Step): Mood => (s.event === 'won' ? 'happy' : s.event === 'gaveUp' || s.event === 'strained' || s.event === 'mistake' ? 'puzzled' : s.event === 'fell' && s.hit !== 'cliff' ? 'wet' : s.event === 'bumped' || s.event === 'fell' ? 'dizzy' : 'idle');
      return new Promise((done) => {
        playing = {
          duration, time: 0, done,
          update(k) {
            const p = Math.min(1, Math.max(0, (k - THINK) / (1 - THINK)));
            if (rival && !other) rival.rest(rivalMood, moodTime);
            if (!step) rabbit.rest(mood, moodTime);
            if (p <= 0) return;
            if (p > 0.12) sight.hide();
            if (step) {
              rabbit.move(step, p); land?.progress(step, p); props?.progress(step, p);
              if (step.event === 'won' && !still) land?.tossGoal(step.toLane, Math.max(0, (p - 0.5) * 2));
              dust(step, p); listen(step, p);
            }
            if (other) rival?.move(other, p);
          },
          end() {
            sight.hide();
            if (step?.event === 'won' && !still) land?.dropGoal(step.toLane);
            else for (const s of [step, other]) if (s?.event === 'won') land?.setGoalVisible(false, s.toLane);
            if (other) rivalMood = after(other);
            if (!step) return;
            mood = after(step);
            moodTime = mood === 'puzzled' ? 1 : 0;
          },
        };
      });
    },
    setFlags(tiles: number[]) { props?.setFlags(tiles); },
    showExample(s: Shroom) { shrooms?.example(s); },
    showTest(list: Shroom[]) { shrooms?.test(list); },
    judge(right: boolean[]) { shrooms?.judge(right); },
    /** Camera close to the rabbit, or on the whole island. */
    setClose(value: boolean) {
      if (close === value || !land) return;
      close = value;
      goalView = frameView();
      if (view) aim(view);
    },
    /** Hearts left of three, or null: this level has none. */
    hearts(left: number | null, label = '') {
      hearts.hidden = left === null; hearts.setAttribute('aria-label', label);
      if (left !== null) hearts.innerHTML = [0, 1, 2].map((i) => `<svg viewBox="0 0 24 24" class="${i < left ? '' : 'lost'}"><path d="M12 20.500C5 15.500 2.500 12 2.500 8.500a4.800 4.800 0 0 1 9.500-1.300 4.800 4.800 0 0 1 9.500 1.300c0 3.500-2.500 7-9.500 12z"/></svg>`).join('');
    },
    think(text: string | null) { thought.hidden = !text; thought.textContent = text ?? ''; placeThought(); },
    play: sound.play,
    /** Short reaction without moving. */
    react(next: Mood) { mood = next; moodTime = 0; },
    /** The rabbit eats or refuses mushroom `i`; then a tick or cross appears. */
    taste(i: number, eats: boolean, right: boolean, duration: number): Promise<void> {
      mood = eats ? 'munch' : 'refuse'; moodTime = 0;
      return new Promise((done) => {
        playing = { duration, time: 0, done, end() { shrooms?.result(i, eats, right); if (right) sound.play('right'); mood = 'idle'; moodTime = 0; } };
      });
    },
    reset,
    destroy() {
      stopFrames();
      observer.disconnect();
      disposeAll(scene);
      renderer?.dispose();
      el.replaceChildren();
    },
  };
}
