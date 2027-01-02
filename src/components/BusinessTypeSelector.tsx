import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  Cake,
  Car,
  Check,
  ChevronDown,
  Coffee,
  Droplets,
  Dumbbell,
  FlaskConical,
  Gem,
  Hotel,
  Laptop,
  Pill,
  Plane,
  Search,
  Scissors,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Smile,
  BookOpen,
  Flower2,
  Glasses,
  Home,
  Utensils,
  Sparkles,
} from 'lucide-react';
import { BUSINESS_CATEGORIES, findBusinessCategory } from '../lib/businessCategories';

interface BusinessTypeSelectorProps {
  value: string;
  customValue: string;
  onChange: (categoryId: string) => void;
  onCustomChange: (val: string) => void;
}

export function getCategoryIcon(id: string) {
  switch (id) {
    case 'perfume-oud':
      return Sparkles;
    case 'jewelry-gold':
      return Gem;
    case 'mobile-accessories':
      return Smartphone;
    case 'electronics-computer':
      return Laptop;
    case 'tea-cafe':
      return Coffee;
    case 'restaurant-dining':
      return Utensils;
    case 'hotel-catering':
      return Hotel;
    case 'bakery-sweets':
      return Cake;
    case 'supermarket-grocery':
      return ShoppingCart;
    case 'pharmacy-medical':
      return Pill;
    case 'dental-clinic':
      return Smile;
    case 'diagnostic-lab':
      return FlaskConical;
    case 'herbal-cosmetics':
      return Droplets;
    case 'beauty-salon':
      return Scissors;
    case 'stationery-books':
      return BookOpen;
    case 'fashion-abaya':
      return Shirt;
    case 'travel-tourism':
      return Plane;
    case 'auto-care':
      return Car;
    case 'gym-fitness':
      return Dumbbell;
    case 'online-home-business':
      return ShoppingBag;
    case 'flowers-gifts':
      return Flower2;
    case 'optical-eyewear':
      return Glasses;
    case 'real-estate':
      return Home;
    default:
      return Briefcase;
  }
}

export function BusinessTypeSelector({
  value,
  customValue,
  onChange,
  onCustomChange,
}: BusinessTypeSelectorProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  const selected = findBusinessCategory(value);
  const SelectedIcon = getCategoryIcon(selected.id);

  const featured = useMemo(
    () => BUSINESS_CATEGORIES.filter((c) => c.featured),
    []
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return BUSINESS_CATEGORIES;
    return BUSINESS_CATEGORIES.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.shortLabel.toLowerCase().includes(q) ||
        c.keywords.toLowerCase().includes(q)
    );
  }, [query]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => searchRef.current?.focus(), 40);
    } else {
      setQuery('');
    }
  }, [open]);

  return (
    <div className="space-y-3">
      {/* Searchable Dropdown */}
      <div ref={wrapRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-haspopup="listbox"
          className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-start transition-colors hover:border-slate-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-rose-600 shadow-xs ring-1 ring-slate-200/70">
              <SelectedIcon className="h-4 w-4" />
            </span>
            <span className="truncate text-sm font-bold text-slate-900">
              {selected.id === 'other-custom' && customValue.trim()
                ? customValue.trim()
                : selected.label}
            </span>
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>

        {open && (
          <div className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="border-b border-slate-100 p-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  ref={searchRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search 24 business types..."
                  className="min-h-[40px] w-full rounded-xl bg-slate-50 ps-9 pe-3 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                />
              </div>
            </div>
            <div role="listbox" className="max-h-72 overflow-y-auto p-1.5">
              {filtered.length === 0 ? (
                <p className="px-3 py-5 text-center text-xs text-slate-500">
                  No matching category — select &quot;Other Custom Business&quot;.
                </p>
              ) : (
                filtered.map((cat) => {
                  const Icon = getCategoryIcon(cat.id);
                  const active = cat.id === value;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        onChange(cat.id);
                        setOpen(false);
                      }}
                      className={`flex min-h-[42px] w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-start text-sm transition-colors ${
                        active
                          ? 'bg-rose-50 font-semibold text-rose-700'
                          : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active ? 'text-rose-600' : 'text-slate-400'
                          }`}
                        />
                        <span className="truncate">{cat.label}</span>
                      </span>
                      {active && <Check className="h-4 w-4 shrink-0 text-rose-600" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* Quick Icon Chips for 1-tap switching */}
      <div className="flex flex-wrap gap-1.5">
        {featured.map((cat) => {
          const Icon = getCategoryIcon(cat.id);
          const active = cat.id === value;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onChange(cat.id)}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{cat.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Custom Business Input when "Other Custom Business" is chosen */}
      {selected.id === 'other-custom' && (
        <input
          type="text"
          value={customValue}
          onChange={(e) => onCustomChange(e.target.value)}
          placeholder="Type your business type (e.g. Tailoring Studio, Pet Care)"
          className="min-h-[44px] w-full rounded-xl border border-rose-200 bg-rose-50/40 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:bg-white focus:outline-none"
        />
      )}
    </div>
  );
}
