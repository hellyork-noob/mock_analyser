import { useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import { useUI } from '../../app/uiStore';
import { useAppearance } from '../../app/appearanceStore';
import { accentPresets, defaultAppearance, type Appearance, type ThemeMode } from '../../app/appearance';
import { useResolvedTheme } from '../../app/useResolvedTheme';
import BackgroundGlassSettings from './BackgroundGlassSettings';

export default function AppearanceSettings() {
  const { theme, setTheme } = useUI();
  const resolved = useResolvedTheme(theme);
  const { preferences, update, reset, presets, savePreset, deletePreset } = useAppearance();
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const extraColor = preferences.studyExtraColors[resolved];
  const defaultExtraColor = defaultAppearance.studyExtraColors[resolved];
  const setExtraColor = (color: string) => {
    update({ studyExtraColors: { ...useAppearance.getState().preferences.studyExtraColors, [resolved]: color } });
  };

  return <section className="appearance-settings" aria-labelledby="appearance-title">
    <div className="between">
      <div><h3 id="appearance-title">Interface</h3><p>Changes apply live and save automatically.</p></div>
      <button className="secondary" type="button" onClick={() => {
        reset();
        setTheme('dark');
        setMessage('Default appearance restored.');
      }}><RotateCcw size={15}/> Reset appearance</button>
    </div>
    <div className="appearance-grid">
      <label>Theme
        <select aria-label="Appearance mode" value={theme} onChange={event => setTheme(event.target.value as ThemeMode)}>
          <option value="dark">Dark</option><option value="light">Light</option><option value="system">System</option>
        </select>
      </label>
      <label>Text color
        <select aria-label="Text color tone" value={preferences.textTone} onChange={event => update({ textTone: event.target.value as Appearance['textTone'] })}>
          <option value="neutral">Soft white / neutral ink</option><option value="cool">Cool gray</option>
          <option value="warm">Warm ivory</option><option value="custom">Custom</option>
        </select>
      </label>
      <label>Interface density
        <select value={preferences.density} onChange={event => update({ density: event.target.value as Appearance['density'] })}>
          <option value="comfortable">Comfortable</option><option value="compact">Compact</option>
        </select>
      </label>
    </div>
    <div className="appearance-accents" role="group" aria-labelledby="appearance-accents-label">
      <span id="appearance-accents-label">Accent color</span>
      {Object.entries(accentPresets).map(([accent, colors]) =>
        <button type="button" key={accent} aria-pressed={preferences.accent === accent}
          onClick={() => update({ accent: accent as Appearance['accent'] })}>
          <span style={{ background: colors[resolved === 'light' ? 1 : 0] }}/>{accent}
        </button>,
      )}
      <label className="appearance-custom">Custom accent
        <input type="color" aria-label="Custom accent color" value={preferences.customAccent}
          onChange={event => update({ accent: 'custom', customAccent: event.target.value })}/>
      </label>
    </div>
    {preferences.textTone === 'custom' && <label className="appearance-custom">
      Custom text for {resolved} mode
      <input type="color" aria-label="Custom text color"
        value={resolved === 'dark' ? preferences.customTextDark : preferences.customTextLight}
        onChange={event => update(resolved === 'dark' ? { customTextDark: event.target.value } : { customTextLight: event.target.value })}/>
    </label>}
    <section className="appearance-group" aria-labelledby="appearance-study-title">
      <div><h3 id="appearance-study-title">Study Planner</h3><p>Editing the weekly chart color for {resolved} mode.</p></div>
      <div className="appearance-chart-controls">
        <label className="appearance-custom">Extra study time
          <input type="color" value={extraColor} onChange={event => setExtraColor(event.target.value)}/>
        </label>
        <button type="button" className="secondary" disabled={extraColor.toLowerCase() === defaultExtraColor}
          onClick={() => setExtraColor(defaultExtraColor)}>Reset chart color</button>
      </div>
      <div className="appearance-chart-preview">
        <div className="appearance-chart-bar" aria-hidden="true"/>
        <div className="study-week-legend"><span>Study time up to goal</span><span>Extra study time</span></div>
      </div>
    </section>
    <BackgroundGlassSettings theme={resolved}/>
    <section className="appearance-group" aria-labelledby="appearance-presets-title">
      <div><h3 id="appearance-presets-title">Appearance presets</h3><p>Save your current appearance to reuse it later.</p></div>
      <form className="appearance-save" onSubmit={event => {
        event.preventDefault();
        const presetName = name.trim();
        if (!presetName) return;
        savePreset({ name: presetName, theme, preferences: { ...preferences } });
        setMessage(`Saved preset “${presetName}”.`);
        setName('');
      }}>
        <input aria-label="Appearance preset name" required maxLength={40} placeholder="Preset name" value={name}
          onChange={event => setName(event.target.value)}/>
        <button className="secondary">Save preset</button>
      </form>
      {presets.length > 0 && <div className="appearance-saved">{presets.map(preset =>
        <div key={preset.name}>
          <button type="button" className="secondary" onClick={() => {
            update(preset.preferences);
            setTheme(preset.theme);
            setMessage(`Applied “${preset.name}”.`);
          }}>{preset.name}</button>
          <button type="button" className="iconbtn" aria-label={`Delete appearance preset ${preset.name}`}
            onClick={() => deletePreset(preset.name)}><Trash2 size={14}/></button>
        </div>,
      )}</div>}
    </section>
    {message && <p role="status">{message}</p>}
  </section>;
}
