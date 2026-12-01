import React from 'react';
import { CHAPTERS } from '../data/chapters';
import {
  ChapterId,
  GameConfig,
  HeroId,
  LayoutId,
  LiveTelemetry,
  ThemeId,
} from '../types/game';

interface ChapterControlsProps {
  activeChapter: ChapterId;
  onSelectChapter: (id: ChapterId) => void;
  config: GameConfig;
  onChangeConfig: (patch: Partial<GameConfig>) => void;
  telemetry: LiveTelemetry;
  onResetDefaults: () => void;
}

interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (val: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}) => (
  <label className="block">
    <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1.5">
      <span>{label}</span>
      <span className="font-mono text-slate-900 tabular-nums">
        {value}
        {unit}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-slate-200 accent-blue-600"
    />
  </label>
);

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({
  label,
  description,
  checked,
  onChange,
}) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    className={`w-full flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
      checked
        ? 'border-blue-200 bg-blue-50/70'
        : 'border-slate-200 bg-white hover:bg-slate-50'
    }`}
  >
    <div>
      <div className="text-xs font-semibold text-slate-900">{label}</div>
      <div className="text-xs text-slate-500 mt-0.5">{description}</div>
    </div>
    <span
      className={`text-xs font-semibold px-2.5 py-1 rounded-md shrink-0 whitespace-nowrap ${
        checked ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
      }`}
    >
      {checked ? 'On' : 'Off'}
    </span>
  </button>
);

export const ChapterControls: React.FC<ChapterControlsProps> = ({
  activeChapter,
  onSelectChapter,
  config,
  onChangeConfig,
  telemetry,
  onResetDefaults,
}) => {
  const chapter = CHAPTERS.find((c) => c.id === activeChapter) ?? CHAPTERS[0];

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5">
      {/* Chapter Step Selector */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-slate-500">
            5 Core Lessons · Step-by-Step
          </span>
          <button
            type="button"
            onClick={onResetDefaults}
            className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
          >
            Reset Defaults
          </button>
        </div>
        <div className="grid grid-cols-5 gap-1 rounded-xl bg-slate-100 p-1">
          {CHAPTERS.map((ch) => {
            const active = ch.id === activeChapter;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onSelectChapter(ch.id)}
                className={`rounded-lg px-2 py-2 text-center transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm font-semibold'
                    : 'text-slate-600 hover:text-slate-900 font-medium'
                }`}
              >
                <div className="font-mono text-[11px] text-blue-600">{ch.indexLabel}</div>
                <div className="text-[11px] truncate">{ch.shortTitle}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Chapter Concept Summary */}
      <div className="border-t border-slate-100 pt-4">
        <h2 className="font-display text-lg font-bold text-slate-900">
          {chapter.title}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          {chapter.summary}
        </p>
        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
          <div className="text-xs font-medium text-slate-700">{chapter.conceptNote}</div>
          <code className="mt-1.5 block font-mono text-[11px] text-blue-700 overflow-x-auto whitespace-nowrap">
            {chapter.formula}
          </code>
        </div>
      </div>

      {/* Active Chapter Interactive Controls */}
      <div className="flex flex-col gap-3.5 border-t border-slate-100 pt-4">
        {activeChapter === 'loop' && (
          <>
            <SliderRow
              label="Time Scale (Loop Speed)"
              value={config.timeScale}
              min={0.25}
              max={2}
              step={0.25}
              unit="×"
              onChange={(timeScale) => onChangeConfig({ timeScale })}
            />

            <div>
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                World Theme
              </span>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
                {(
                  [
                    { id: 'meadow', label: 'Meadow' },
                    { id: 'dungeon', label: 'Dungeon' },
                    { id: 'orbit', label: 'Orbit' },
                  ] as Array<{ id: ThemeId; label: string }>
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeConfig({ theme: item.id })}
                    className={`rounded-lg py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      config.theme === item.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <ToggleRow
              label="Show Coordinate Grid"
              description="Visualize pixel coordinates (x, y) on canvas"
              checked={config.showGrid}
              onChange={(showGrid) => onChangeConfig({ showGrid })}
            />
          </>
        )}

        {activeChapter === 'physics' && (
          <>
            <SliderRow
              label="Move Speed"
              value={config.moveSpeed}
              min={120}
              max={480}
              step={20}
              unit=" px/s"
              onChange={(moveSpeed) => onChangeConfig({ moveSpeed })}
            />
            <SliderRow
              label="Gravity Pull"
              value={config.gravity}
              min={450}
              max={2400}
              step={50}
              unit=" px/s²"
              onChange={(gravity) => onChangeConfig({ gravity })}
            />
            <SliderRow
              label="Jump Power"
              value={config.jumpForce}
              min={320}
              max={820}
              step={20}
              unit=" px/s"
              onChange={(jumpForce) => onChangeConfig({ jumpForce })}
            />

            <div>
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                Hero Character
              </span>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
                {(
                  [
                    { id: 'bot', label: 'Spark Bot' },
                    { id: 'knight', label: 'Knight' },
                    { id: 'fox', label: 'Pixel Fox' },
                  ] as Array<{ id: HeroId; label: string }>
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeConfig({ hero: item.id })}
                    className={`rounded-lg py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      config.hero === item.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <ToggleRow
              label="Show Velocity Vector"
              description="Draw live speed and direction arrow from player"
              checked={config.showVelocity}
              onChange={(showVelocity) => onChangeConfig({ showVelocity })}
            />
          </>
        )}

        {activeChapter === 'collisions' && (
          <>
            <div>
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                Platform Level Layout
              </span>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
                {(
                  [
                    { id: 'staircase', label: 'Staircase' },
                    { id: 'bridge', label: 'Gap Bridge' },
                    { id: 'arena', label: 'Arena' },
                  ] as Array<{ id: LayoutId; label: string }>
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeConfig({ layout: item.id })}
                    className={`rounded-lg py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      config.layout === item.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <SliderRow
              label="Patrolling Hazards"
              value={config.hazardCount}
              min={0}
              max={4}
              step={1}
              unit=" spikes"
              onChange={(hazardCount) => onChangeConfig({ hazardCount })}
            />

            <ToggleRow
              label="Show Bounding Hitboxes"
              description="Reveal green/red AABB collision rectangles"
              checked={config.showHitboxes}
              onChange={(showHitboxes) => onChangeConfig({ showHitboxes })}
            />
          </>
        )}

        {activeChapter === 'rules' && (
          <>
            <SliderRow
              label="Coins Needed to Win"
              value={config.coinTarget}
              min={3}
              max={8}
              step={1}
              unit=" coins"
              onChange={(coinTarget) => onChangeConfig({ coinTarget })}
            />
            <SliderRow
              label="Starting Lives"
              value={config.startingLives}
              min={1}
              max={5}
              step={1}
              unit=" lives"
              onChange={(startingLives) => onChangeConfig({ startingLives })}
            />
            <SliderRow
              label="Enemy Patrol Speed"
              value={config.hazardSpeed}
              min={0}
              max={240}
              step={20}
              unit=" px/s"
              onChange={(hazardSpeed) => onChangeConfig({ hazardSpeed })}
            />
          </>
        )}

        {activeChapter === 'juice' && (
          <>
            <ToggleRow
              label="Squash & Stretch"
              description="Flex character sprite on jump and landing"
              checked={config.enableSquash}
              onChange={(enableSquash) => onChangeConfig({ enableSquash })}
            />
            <ToggleRow
              label="Particle Bursts"
              description="Spawn sparks on jumps, coins, and impacts"
              checked={config.enableParticles}
              onChange={(enableParticles) => onChangeConfig({ enableParticles })}
            />
            <ToggleRow
              label="Camera Screen Shake"
              description="Subtle impact jolt when taking damage"
              checked={config.enableShake}
              onChange={(enableShake) => onChangeConfig({ enableShake })}
            />
            <ToggleRow
              label="Synthesized Audio FX"
              description="Real-time Web Audio chimes and retro jump tones"
              checked={config.enableAudio}
              onChange={(enableAudio) => onChangeConfig({ enableAudio })}
            />
          </>
        )}
      </div>

      {/* Live Real-Time Variables Readout */}
      <div className="border-t border-slate-100 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 font-mono tabular-nums">
        <span>
          pos({telemetry.playerX}, {telemetry.playerY})
        </span>
        <span>
          vel({telemetry.velocityX}, {telemetry.velocityY})
        </span>
        <span>
          {telemetry.fps} FPS · {telemetry.deltaTimeMs}ms dt
        </span>
      </div>
    </div>
  );
};
