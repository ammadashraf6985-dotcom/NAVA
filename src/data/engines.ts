export interface EngineProfile {
  id: 'construct' | 'godot' | 'unity';
  name: string;
  tagline: string;
  difficulty: string;
  scripting: string;
  pricing: string;
  bestFor: string;
  recommendedFor2D: boolean;
  pros: string[];
  cons: string[];
}

export const ENGINE_PROFILES: EngineProfile[] = [
  {
    id: 'construct',
    name: 'Construct 3',
    tagline: 'Browser-based visual 2D game maker',
    difficulty: 'Easiest to start',
    scripting: 'Visual Event Sheets (no code required)',
    pricing: 'Free tier (event limit) · Paid subscription',
    bestFor: 'Total beginners building 2D games on day one',
    recommendedFor2D: true,
    pros: [
      'Runs right in your web browser with zero installation or heavy setup',
      'Event Sheets teach game logic ("When player touches coin -> Add 1 to score") without syntax typos',
      'Built-in sprite editor, physics behaviors, and 1-click HTML5 web export',
    ],
    cons: [
      'Strictly 2D (not meant for full 3D worlds)',
      'Free version caps the number of events/rules per project',
      'Skills transfer conceptually, though it does not teach a mainstream programming language by default',
    ],
  },
  {
    id: 'godot',
    name: 'Godot Engine',
    tagline: 'Lightweight, open-source 2D & 3D powerhouse',
    difficulty: 'Best long-term 2D choice',
    scripting: 'GDScript (Python-like) or C#',
    pricing: '100% Free & Open Source (MIT license, zero royalties)',
    bestFor: 'Beginners ready to learn real coding for 2D indie games',
    recommendedFor2D: true,
    pros: [
      'True dedicated 2D engine (pixel-accurate coordinates, tilemaps, and fast 2D rendering)',
      'GDScript is clean, readable, and much friendlier than C# or C++ for first-time coders',
      'Tiny download (~100 MB), starts in seconds, and completely free forever with no royalties',
    ],
    cons: [
      'Smaller job market and fewer commercial third-party plugins than Unity',
      'Console porting requires extra third-party middleware',
      'Requires learning basic programming concepts (variables, functions, signals)',
    ],
  },
  {
    id: 'unity',
    name: 'Unity',
    tagline: 'Industry-standard 2D & 3D commercial engine',
    difficulty: 'Steeper learning curve',
    scripting: 'C#',
    pricing: 'Free Personal tier (revenue caps & splash/runtime terms apply)',
    bestFor: 'Aspiring 3D developers or students aiming for studio jobs',
    recommendedFor2D: false,
    pros: [
      'Massive tutorial library, Asset Store, and community support for almost every genre',
      'Industry-standard C# skills transfer directly to professional studio roles',
      'Seamless path from 2D mobile games to full 3D, VR, and console releases',
    ],
    cons: [
      'Heavy editor (multi-GB install) with slow compile times on older laptops',
      '2D tools sit on top of a 3D engine, adding extra complexity for simple 2D games',
      'C# syntax, components, and editor menus can overwhelm total beginners at first',
    ],
  },
];
