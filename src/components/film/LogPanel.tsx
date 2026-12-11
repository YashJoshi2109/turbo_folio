import React from 'react';
import { useCurrentFrame } from 'remotion';
import { AGENTS, C, FPS, LOGBOX, MONO, SCENE_LEN, W, ramp } from './theme';
import { LOGS, kindCounts, type LogEntry } from './logs';

const visible = (entries: LogEntry[], f: number) => entries.filter((e) => e.at <= f);

/** Right-hand live agent log. `sceneIndex` is 0-based; `f` is the local frame. */
export const LogPanel: React.FC<{ sceneIndex: number }> = ({ sceneIndex }) => {
  const f = useCurrentFrame();
  const shown = visible(LOGS[sceneIndex], f);
  const last = shown.slice(-9);
  return (
    <div
      style={{
        position: 'absolute',
        left: LOGBOX.x,
        top: LOGBOX.y,
        width: LOGBOX.w,
        height: LOGBOX.h,
        background: C.panel,
        border: `1px solid ${C.line}`,
        borderRadius: 10,
        overflow: 'hidden',
        fontFamily: MONO,
      }}
    >
      <div style={{ padding: '10px 14px', borderBottom: `1px solid ${C.line}`, color: C.mute, fontSize: 12, letterSpacing: 2 }}>
        AGENT LOG
      </div>
      <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {last.map((e, i) => {
          const a = ramp(f, e.at, 8);
          return (
            <div key={`${e.at}-${i}`} style={{ opacity: a, transform: `translateY(${(1 - a) * 8}px)`, fontSize: 13, lineHeight: 1.35 }}>
              <span style={{ color: AGENTS[e.agent] }}>{e.agent}</span>
              <span style={{ color: C.mute }}> {e.kind === 'file' ? 'wrote' : e.kind === 'tool' ? 'tool' : 'says'} </span>
              <span style={{ color: C.paper }}>{e.text}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Bottom counter bar. All numbers are counts of lines/agents shown in this film. */
export const CounterBar: React.FC<{ sceneIndex: number }> = ({ sceneIndex }) => {
  const f = useCurrentFrame();
  let tool = 0;
  let file = 0;
  for (let s = 0; s <= sceneIndex; s++) {
    const c = kindCounts(LOGS[s], s === sceneIndex ? f : SCENE_LEN);
    tool += c.tool;
    file += c.file;
  }
  const agents = new Set(visible(LOGS[sceneIndex], f).map((e) => e.agent)).size;
  const sec = Math.floor((sceneIndex * SCENE_LEN + f) / FPS);
  const cell = (label: string, value: string, color = C.paper) => (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
      <span style={{ color: C.mute, fontSize: 12, letterSpacing: 1.5 }}>{label}</span>
      <span style={{ color, fontSize: 24, fontWeight: 700 }}>{value}</span>
    </div>
  );
  return (
    <div
      style={{
        position: 'absolute',
        left: 32,
        top: 640,
        width: W - 64,
        height: 44,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 18px',
        background: C.panel,
        border: `1px solid ${C.line}`,
        borderRadius: 10,
        fontFamily: MONO,
      }}
    >
      {cell('AGENTS ACTIVE', String(agents), C.acid)}
      {cell('TOOL CALLS SHOWN', String(tool))}
      {cell('FILES SHOWN', String(file))}
      {cell('ELAPSED', `00:${String(sec).padStart(2, '0')}`)}
    </div>
  );
};
