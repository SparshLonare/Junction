import { NAGPUR_AREAS_BY_ZONE, NAGPUR_QUICK_PRESETS } from '../data/nagpurAreas';

/**
 * Reusable Nagpur-wide area picker: grouped dropdown covering all zones of Nagpur
 * plus quick-select pills for popular hubs across Central, West, East, North, South & industrial belts.
 */
export function NagpurAreaPicker({
  selectedLat,
  selectedLng,
  selectedLabel = '',
  onSelect,
  selectLabel = 'Pick any Nagpur locality',
  compact = false,
}) {
  const matchedArea = NAGPUR_AREAS_BY_ZONE.flatMap((z) => z.areas).find(
    (a) =>
      (selectedLat !== '' &&
        selectedLng !== '' &&
        a.lat === String(selectedLat) &&
        a.lng === String(selectedLng)) ||
      (selectedLabel && a.label.toLowerCase() === selectedLabel.trim().toLowerCase())
  );

  const handleSelectChange = (e) => {
    const id = e.target.value;
    if (!id) return;
    const area = NAGPUR_AREAS_BY_ZONE.flatMap((z) => z.areas).find((a) => a.id === id);
    if (area) onSelect(area);
  };

  return (
    <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
      <div>
        <label className="sr-only" htmlFor={compact ? 'search-nagpur-area-select' : 'reg-nagpur-area-select'}>
          {selectLabel}
        </label>
        <select
          id={compact ? 'search-nagpur-area-select' : 'reg-nagpur-area-select'}
          value={matchedArea?.id || ''}
          onChange={handleSelectChange}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 shadow-xs focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
        >
          <option value="">{selectLabel} (all zones)...</option>
          {NAGPUR_AREAS_BY_ZONE.map((zone) => (
            <optgroup key={zone.id} label={zone.label}>
              {zone.areas.map((area) => (
                <option key={area.id} value={area.id}>
                  {area.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {!compact && (
          <span className="mr-0.5 text-[11px] font-semibold text-slate-500">Quick picks:</span>
        )}
        {NAGPUR_QUICK_PRESETS.map((preset) => {
          const isSelected =
            selectedLat !== '' &&
            selectedLng !== '' &&
            String(selectedLat) === preset.lat &&
            String(selectedLng) === preset.lng;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelect(preset)}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                isSelected
                  ? 'border-orange-600 bg-orange-600 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-orange-400 hover:text-orange-700'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
