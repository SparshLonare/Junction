import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ArrowRight,
  Package,
  Radar,
  PlusCircle,
  ClipboardList,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { NAGPUR_AREAS_BY_ZONE } from '../data/nagpurAreas';

const QUICK_SEARCH_TERMS = [
  '6204 bearing',
  'M18 prox sensor',
  'V-belt B52',
  'solenoid valve',
  'oil seal',
];

const VALUE_STRIP = [
  {
    title: 'Live Local Inventory',
    description: 'Real stock from verified Nagpur dealers.',
  },
  {
    title: 'Broadcast Urgent Requests',
    description: 'Ping multiple shops at once when a machine stops.',
  },
  {
    title: 'Direct Call & WhatsApp',
    description: 'No middlemen or checkout delays.',
  },
];

function HeroInteractiveBackground({ sectionRef }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const spacing = 28;
    const influenceRadius = 155;
    const maxPush = 5.5;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = null;
    let pointer = { x: -9999, y: -9999, active: false };
    let ripples = [];
    let dots = [];

    const buildGrid = () => {
      dots = [];
      const cols = Math.ceil(width / spacing) + 1;
      const rows = Math.ceil(height / spacing) + 1;
      const offsetX = (width - (cols - 1) * spacing) / 2;
      const offsetY = (height - (rows - 1) * spacing) / 2;

      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const bx = offsetX + c * spacing;
          const by = offsetY + r * spacing;
          dots.push({ bx, by, x: bx, y: by, heat: 0 });
        }
      }
    };

    const drawStatic = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      for (let i = 0; i < dots.length; i += 1) {
        const d = dots[i];
        ctx.beginPath();
        ctx.arc(d.bx, d.by, 1.25, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const renderFrame = (now) => {
      rafId = null;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Drop finished ripples
      ripples = ripples.filter((rp) => now - rp.start < 950);

      let needsMoreFrames = pointer.active || ripples.length > 0;

      for (let i = 0; i < dots.length; i += 1) {
        const d = dots[i];
        let tx = d.bx;
        let ty = d.by;
        let targetHeat = 0;

        // Cursor magnetic repulsion
        if (pointer.active) {
          const dx = d.bx - pointer.x;
          const dy = d.by - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < influenceRadius && dist > 0.001) {
            const falloff = 1 - dist / influenceRadius;
            const eased = falloff * falloff;
            const push = eased * maxPush;
            tx += (dx / dist) * push;
            ty += (dy / dist) * push;
            targetHeat = Math.max(targetHeat, eased);
          }
        }

        // Click mechanical ripple waves
        for (let j = 0; j < ripples.length; j += 1) {
          const rp = ripples[j];
          const age = (now - rp.start) / 950;
          const waveRadius = age * 360;
          const dist = Math.hypot(d.bx - rp.x, d.by - rp.y);
          const band = Math.abs(dist - waveRadius);
          if (band < 36) {
            const wave = (1 - band / 36) * (1 - age);
            const dirX = dist > 0.001 ? (d.bx - rp.x) / dist : 0;
            const dirY = dist > 0.001 ? (d.by - rp.y) / dist : 0;
            tx += dirX * wave * 4;
            ty += dirY * wave * 4;
            targetHeat = Math.max(targetHeat, wave * 0.85);
          }
        }

        // Damped spring easing back to rest position
        d.x += (tx - d.x) * 0.2;
        d.y += (ty - d.y) * 0.2;
        d.heat += (targetHeat - d.heat) * 0.18;

        if (
          Math.abs(tx - d.x) > 0.05 ||
          Math.abs(ty - d.y) > 0.05 ||
          Math.abs(targetHeat - d.heat) > 0.01
        ) {
          needsMoreFrames = true;
        }

        // Interpolate slate #0F172A (15,23,42) -> safety orange #F97316 (249,115,22)
        const h = d.heat;
        const cr = Math.round(15 + (249 - 15) * h);
        const cg = Math.round(23 + (115 - 23) * h);
        const cb = Math.round(42 + (22 - 42) * h);
        const alpha = 0.14 + h * 0.62;
        const radius = 1.2 + h * 1.15;

        ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (needsMoreFrames) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const schedule = () => {
      if (reducedMotion) {
        drawStatic();
        return;
      }
      if (!rafId) rafId = requestAnimationFrame(renderFrame);
    };

    const resize = () => {
      const rect = section.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      buildGrid();
      if (reducedMotion) drawStatic();
      else schedule();
    };

    const onPointerMove = (e) => {
      if (e.pointerType === 'touch' || reducedMotion) return;
      const rect = section.getBoundingClientRect();
      pointer = { x: e.clientX - rect.left, y: e.clientY - rect.top, active: true };
      schedule();
    };

    const onPointerLeave = () => {
      pointer.active = false;
      schedule();
    };

    const onPointerDown = (e) => {
      if (reducedMotion || e.target.closest?.('a, button, input, form, label')) return;
      const rect = section.getBoundingClientRect();
      ripples.push({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        start: performance.now(),
      });
      if (ripples.length > 3) ripples.shift();
      schedule();
    };

    const ro = new ResizeObserver(resize);
    ro.observe(section);
    resize();

    section.addEventListener('pointermove', onPointerMove);
    section.addEventListener('pointerleave', onPointerLeave);
    section.addEventListener('pointerdown', onPointerDown);

    return () => {
      ro.disconnect();
      section.removeEventListener('pointermove', onPointerMove);
      section.removeEventListener('pointerleave', onPointerLeave);
      section.removeEventListener('pointerdown', onPointerDown);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [sectionRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

export function HomePage() {
  const { isAuthenticated, user } = useAuth();
  const [query, setQuery] = useState('');
  const heroRef = useRef(null);
  const navigate = useNavigate();

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  };

  return (
    <div className="bg-[#F8F9FA] text-[#0F172A]">
      {/* Hero Section: flat utilitarian layout with interactive dot surface */}
      <section
        ref={heroRef}
        className="relative overflow-hidden border-b border-[#E2E8F0] bg-[#F8F9FA]"
      >
        <HeroInteractiveBackground sectionRef={heroRef} />
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8 lg:py-14">
          <div className="max-w-3xl">
            <h1 className="text-3xl font-extrabold leading-[1.12] tracking-tight text-[#0F172A] sm:text-4xl lg:text-[46px]">
              Spare parts in Nagpur, ready for pickup.
            </h1>

            <p className="mt-3.5 max-w-xl text-base leading-relaxed text-slate-600">
              Search live inventory across Nagpur. Call or WhatsApp local dealers in one tap.
            </p>

            {/* Search Bar */}
            <form onSubmit={handleQuickSearch} className="mt-6 max-w-2xl">
              <div className="flex flex-col gap-2 rounded-lg border border-[#CBD5E1] bg-white p-1.5 transition focus-within:border-[#F97316] sm:flex-row sm:items-center">
                <div className="flex flex-1 items-center gap-2.5 px-2.5">
                  <Search className="h-4.5 w-4.5 shrink-0 text-slate-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search part number or name (e.g., 6204 bearing, M18 sensor, B52 belt)"
                    aria-label="Search part number or name"
                    className="w-full bg-transparent py-2 text-sm text-[#0F172A] placeholder-slate-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md bg-[#F97316] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 active:bg-orange-700"
                >
                  Search Stock
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              {/* Popular Searches */}
              <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs">
                <span className="font-semibold text-slate-500">Popular:</span>
                {QUICK_SEARCH_TERMS.map((term) => (
                  <Link
                    key={term}
                    to={`/search?q=${encodeURIComponent(term)}`}
                    className="rounded-md border border-[#E2E8F0] bg-white px-2 py-1 font-medium text-slate-700 transition hover:border-slate-400 hover:text-[#0F172A]"
                  >
                    {term}
                  </Link>
                ))}
              </div>
            </form>

            {/* Auth / Role Action Links */}
            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              {!isAuthenticated ? (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#0F172A] bg-[#0F172A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                  >
                    Register Your Business
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] transition hover:border-slate-400 hover:bg-slate-50"
                  >
                    Log in
                  </Link>
                </>
              ) : user?.role === 'supplier' ? (
                <>
                  <Link
                    to="/requests/nearby"
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#0F172A] bg-[#0F172A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                  >
                    <Radar className="h-4 w-4 text-[#F97316]" />
                    View Nearby Urgent Requests
                  </Link>
                  <Link
                    to="/inventory"
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] transition hover:border-slate-400 hover:bg-slate-50"
                  >
                    <Package className="h-4 w-4" />
                    Manage My Stock
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    to="/requests/new"
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#F97316] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
                  >
                    <PlusCircle className="h-4 w-4" />
                    Post Urgent Request
                  </Link>
                  <Link
                    to="/requests/mine"
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] transition hover:border-slate-400 hover:bg-slate-50"
                  >
                    <ClipboardList className="h-4 w-4" />
                    View My Requests
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Below the Fold: Minimal 3-Column Strip */}
      <section className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid divide-y divide-[#E2E8F0] md:grid-cols-3 md:divide-x md:divide-y-0">
            {VALUE_STRIP.map((item) => (
              <div key={item.title} className="py-6 md:px-6 md:first:pl-0 md:last:pr-0">
                <h2 className="text-sm font-bold tracking-tight text-[#0F172A]">
                  {item.title}
                </h2>
                <p className="mt-1 text-sm text-slate-600">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Nagpur Area Directory & Role Links */}
      <section className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5">
          <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#E2E8F0] pb-3.5">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">
                All Areas of Nagpur
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Jump directly to stocked parts in any locality or industrial belt, or add your own area on signup.
              </p>
            </div>
            <Link
              to="/search?radius=0"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#F97316] hover:text-orange-700"
            >
              Search all Nagpur
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {NAGPUR_AREAS_BY_ZONE.map((zone) => (
              <div key={zone.id} className="rounded-md border border-[#E2E8F0] bg-[#F8F9FA] p-3">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  {zone.label}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {zone.areas.map((area) => (
                    <Link
                      key={area.id}
                      to={`/search?area=${encodeURIComponent(area.label)}&radius=0`}
                      className="rounded-md border border-[#E2E8F0] bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 transition hover:border-slate-400 hover:text-[#0F172A]"
                    >
                      {area.label}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-4 rounded-lg border border-[#E2E8F0] bg-white p-5 md:grid-cols-2 md:items-center">
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">
              For factories, workshops, and parts dealers
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              List surplus or counter stock via manual entry or Excel/CSV upload, and respond to urgent breakdown requests nearby.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 md:justify-end">
            <Link
              to="/register?role=factory"
              className="rounded-md border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] transition hover:border-slate-400 hover:bg-slate-50"
            >
              Join as Factory
            </Link>
            <Link
              to="/register?role=supplier"
              className="rounded-md bg-[#F97316] px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-600"
            >
              Join as Supplier / Dealer
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
