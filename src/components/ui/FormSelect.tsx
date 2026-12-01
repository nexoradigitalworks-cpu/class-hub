import React from 'react';
import { ChevronDown } from 'lucide-react';
import { SelectOption } from './CustomSelect';

interface FormSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  compact?: boolean;
  required?: boolean;
}

export const FormSelect: React.FC<FormSelectProps> = ({
  value,
  onChange,
  options,
  label,
  placeholder,
  disabled = false,
  className = '',
  compact = false,
  required = false
}) => {
  // Check if options have groups
  const hasGroups = options.some(opt => Boolean(opt.group));

  let groupedOptions: { name: string; items: SelectOption[] }[] = [];
  if (hasGroups) {
    const groupsMap = new Map<string, SelectOption[]>();
    options.forEach(opt => {
      const g = opt.group || 'Altro';
      if (!groupsMap.has(g)) groupsMap.set(g, []);
      groupsMap.get(g)!.push(opt);
    });
    groupedOptions = Array.from(groupsMap.entries()).map(([name, items]) => ({
      name,
      items
    }));
  }

  return (
    <div className={`w-full min-w-0 ${className}`}>
      {label && (
        <label className="block text-xs font-bold text-slate-700 mb-1.5 tracking-tight">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}

      <div className="relative w-full min-w-0">
        <select
          value={value}
          disabled={disabled}
          required={required}
          onChange={(e) => onChange(e.target.value)}
          className={`block w-full min-w-0 max-w-full box-border bg-white border border-slate-200 text-slate-900 rounded-xl font-medium transition shadow-2xs appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 ${
            compact 
              ? 'h-9 sm:h-8 pl-2.5 pr-7 text-sm sm:text-xs bg-slate-50/80 hover:bg-white border-slate-200/80 rounded-lg text-slate-700 shadow-none hover:border-slate-300' 
              : 'h-[44px] sm:h-[42px] pl-3 sm:pl-3.5 pr-9 sm:pr-10 text-base sm:text-sm'
          } ${disabled ? 'bg-slate-50 text-slate-400 cursor-not-allowed' : 'hover:border-slate-300'}`}
        >
          {placeholder && (
            <option value="" disabled className="text-slate-400">
              {placeholder}
            </option>
          )}

          {hasGroups
            ? groupedOptions.map((group) => (
                <optgroup key={group.name} label={group.name} className="font-bold text-slate-900">
                  {group.items.map((opt) => (
                    <option key={opt.value} value={opt.value} className="font-normal text-slate-800 py-1">
                      {opt.label} {opt.description ? ` (${opt.description})` : ''}
                    </option>
                  ))}
                </optgroup>
              ))
            : options.map((opt) => (
                <option key={opt.value} value={opt.value} className="font-normal text-slate-800 py-1">
                  {opt.label} {opt.badge ? ` [${opt.badge}]` : ''} {opt.description ? ` - ${opt.description}` : ''}
                </option>
              ))}
        </select>

        <div className={`absolute top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 flex items-center ${
          compact ? 'right-2' : 'right-3.5'
        }`}>
          <ChevronDown className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
        </div>
      </div>
    </div>
  );
};
