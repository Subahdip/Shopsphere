import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cpu,
  Flame,
  Gamepad2,
  Headphones,
  Laptop,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tag,
  Truck,
  Watch,
  Zap,
} from "lucide-react";

import api from "../services/api";
import ProductCard from "../components/ProductCard";
import ChristmasBanner from "../components/ChristmasBanner";

const HERO_SLIDES = [
  {
    id: 1,
    eyebrow: "SHOPSPHERE TECH FEST • 2026",
    title: "Next-Gen Laptops & Workstations",
    offer: "Up to 35% Off + No-Cost EMI from ₹2,499/mo",
    cta: "Shop Laptops",
    link: "/shop",
    accent: "#38bdf8",
    image:
      "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: 2,
    eyebrow: "FLAGSHIP UPGRADE EVENT",
    title: "Pro 5G Smartphones & Wearables",
    offer: "Extra ₹5,000 Exchange Bonus + Instant Bank Cashback",
    cta: "Explore Mobiles",
    link: "/shop",
    accent: "#a78bfa",
    image:
      "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: 3,
    eyebrow: "STUDIO AUDIO & GAMING DROP",
    title: "Spatial ANC Headphones & Gear",
    offer: "Flat 30% Off + Free Carry Case on Select Models",
    cta: "Browse Audio",
    link: "/shop",
    accent: "#34d399",
    image:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85",
  },
];

const QUICK_NAV = [
  { label: "Hot Deals", icon: Flame, badge: "LIVE", link: "/shop" },
  { label: "Laptops", icon: Laptop, link: "/shop" },
  { label: "Smartphones", icon: Smartphone, badge: "5G", link: "/shop" },
  { label: "Audio", icon: Headphones, link: "/shop" },
  { label: "Wearables", icon: Watch, link: "/shop" },
  { label: "Gaming", icon: Gamepad2, link: "/shop" },
  { label: "Components", icon: Cpu, link: "/shop" },
];

const CURATED_COLLECTIONS = [
  {
    title: "Workspace & Productivity",
    tag: "UP TO 40% OFF",
    linkText: "Shop workspace",
    link: "/shop",
    items: [
      {
        name: "Ultrabooks",
        img: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "4K Displays",
        img: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "Keyboards",
        img: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "USB-C Hubs",
        img: "https://images.unsplash.com/photo-1625842268584-8f3296236761?auto=format&fit=crop&w=400&q=80",
      },
    ],
  },
  {
    title: "Mobile & Everyday Carry",
    tag: "NEW ARRIVALS",
    linkText: "Explore mobile",
    link: "/shop",
    items: [
      {
        name: "Flagship Phones",
        img: "https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "Wireless Buds",
        img: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "GaN Chargers",
        img: "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "Smartwatches",
        img: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=400&q=80",
      },
    ],
  },
  {
    title: "Creator & Gaming Setup",
    tag: "MIN 25% OFF",
    linkText: "Browse gaming",
    link: "/shop",
    items: [
      {
        name: "Pro Headsets",
        img: "https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "Controllers",
        img: "https://images.unsplash.com/photo-1600080972464-8e5f35f63d08?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "Desk Speakers",
        img: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=400&q=80",
      },
      {
        name: "Action Cams",
        img: "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=400&q=80",
      },
    ],
  },
];

export default function Home() {
  const [products, setProducts] = useState([]);
  const [error, setError] = useState("");
  const [slideIndex, setSlideIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(11400);

  useEffect(() => {
    api
      .get("/products?featured=true")
      .then(({ data }) => setProducts(data))
      .catch(() =>
        setError(
          "Could not load products. Check that the API and MongoDB are running.",
        ),
      );
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 11400));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTimer = (sec) => {
    const h = String(Math.floor(sec / 3600)).padStart(2, "0");
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${h}:${m}:${s}`;
  };

  const activeSlide = HERO_SLIDES[slideIndex];

  return (
    <main className="ss-home">
      {/* 1. COMPACT CATEGORY PILL STRIP */}
      <nav className="ss-cat-bar" aria-label="Product categories">
        <div className="ss-container ss-cat-scroll">
          {QUICK_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <Link to={item.link} key={item.label} className="ss-cat-pill">
                <Icon size={16} />
                <span>{item.label}</span>
                {item.badge && <em className="ss-pill-tag">{item.badge}</em>}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* 2. SLEEK PROMO BANNER + MINI OFFER STRIP */}
      <section className="ss-container ss-hero-section">
        <div className="ss-hero-card">
          <button
            type="button"
            className="ss-nav-arrow ss-left"
            onClick={() =>
              setSlideIndex(
                (prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length,
              )
            }
            aria-label="Previous slide"
          >
            <ChevronLeft size={20} />
          </button>

          <div className="ss-hero-copy">
            <span
              className="ss-hero-eyebrow"
              style={{ color: activeSlide.accent }}
            >
              <Sparkles size={14} /> {activeSlide.eyebrow}
            </span>
            <h1>{activeSlide.title}</h1>
            <p>{activeSlide.offer}</p>

            <div className="ss-hero-actions">
              <Link to={activeSlide.link} className="ss-btn-primary">
                {activeSlide.cta} <ArrowUpRight size={17} />
              </Link>
              <a href="#featured" className="ss-btn-ghost">
                Today's Flash Deals
              </a>
            </div>
          </div>

          <div className="ss-hero-media">
            <img src={activeSlide.image} alt={activeSlide.title} />
            <div className="ss-hero-glow" />
          </div>

          <button
            type="button"
            className="ss-nav-arrow ss-right"
            onClick={() =>
              setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length)
            }
            aria-label="Next slide"
          >
            <ChevronRight size={20} />
          </button>

          <div className="ss-dots">
            {HERO_SLIDES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                className={`ss-dot ${idx === slideIndex ? "active" : ""}`}
                onClick={() => setSlideIndex(idx)}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
        </div>
        {/* ChristmasBanner EVENT & COUPON BAR */}
        <ChristmasBanner promoCode="SPHERE500" />
        {/* MINI EVENT & COUPON BAR */}
        <div className="ss-offer-ribbon">
          <div className="ss-ribbon-item">
            <Tag size={15} />
            <span>
              Code <strong>SPHERE500</strong> — Flat ₹500 off orders above
              ₹1,999
            </span>
          </div>
          <div className="ss-ribbon-item">
            <Zap size={15} />
            <span>
              <strong>10% Instant Bank Offer</strong> on select credit cards
            </span>
          </div>
          <div className="ss-ribbon-item">
            <Truck size={15} />
            <span>
              <strong>Free Express Shipping</strong> on all orders
            </span>
          </div>
        </div>
      </section>

      {/* 3. CURATED 3-COLUMN QUAD DEAL CARDS (Marketplace Reference, Brand Styling) */}
      <section className="ss-container ss-collections-section">
        <div className="ss-collections-grid">
          {CURATED_COLLECTIONS.map((group) => (
            <div className="ss-collection-card" key={group.title}>
              <div className="ss-collection-top">
                <h3>{group.title}</h3>
                <span className="ss-mini-badge">{group.tag}</span>
              </div>

              <div className="ss-quad-tiles">
                {group.items.map((tile) => (
                  <Link to={group.link} key={tile.name} className="ss-tile">
                    <div className="ss-tile-img">
                      <img src={tile.img} alt={tile.name} loading="lazy" />
                    </div>
                    <span>{tile.name}</span>
                  </Link>
                ))}
              </div>

              <Link to={group.link} className="ss-collection-link">
                {group.linkText} <ArrowRight size={15} />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* 4. FEATURED DEALS WITH FLASH COUNTDOWN */}
      <section id="featured" className="ss-container ss-deals-section">
        <div className="ss-section-header">
          <div className="ss-header-left">
            <div>
              <span className="ss-eyebrow-sm">CURATED DROPS</span>
              <h2>Deals Worth Exploring</h2>
            </div>

            <div className="ss-countdown-chip">
              <Clock size={14} />
              <span>Ends in {formatTimer(secondsLeft)}</span>
            </div>
          </div>

          <Link to="/shop" className="ss-see-all">
            View all products <ArrowUpRight size={16} />
          </Link>
        </div>

        {error && <p className="notice error">{error}</p>}

        <div className="ss-products-grid">
          {products.slice(0, 4).map((product, index) => (
            <div className="ss-product-wrap" key={product._id}>
              <div className="ss-product-top-tag">
                <span>0{index + 1} • FEATURED DEAL</span>
              </div>
              <ProductCard product={product} />
            </div>
          ))}

          {!products.length && !error && (
            <div className="ss-empty-load">
              Loading latest ShopSphere deals...
            </div>
          )}
        </div>
      </section>

      {/* 5. COMPACT EVENT & PROMO BANNERS (2-COLUMN) */}
      <section className="ss-container ss-promo-banners">
        <Link to="/shop" className="ss-promo-card ss-promo-dark">
          <div>
            <span className="ss-promo-kicker">TRADE-IN PROGRAM</span>
            <h3>Upgrade Old Tech. Save Up to ₹8,000.</h3>
            <p>Instant valuation & doorstep pickup on laptops and phones.</p>
          </div>
          <span className="ss-promo-arrow">
            <ArrowUpRight size={20} />
          </span>
        </Link>

        <Link to="/shop" className="ss-promo-card ss-promo-accent">
          <div>
            <span className="ss-promo-kicker">STUDENT & CREATOR PASS</span>
            <h3>Extra 10% Off Workstations & Audio</h3>
            <p>Verify once and unlock year-round member pricing.</p>
          </div>
          <span className="ss-promo-arrow">
            <ArrowUpRight size={20} />
          </span>
        </Link>
      </section>

      {/* 6. SLEEK TRUST FOOTER STRIP */}
      <section className="ss-container ss-trust-strip">
        <div className="ss-trust-item">
          <Truck size={20} />
          <div>
            <strong>Fast Dispatch</strong>
            <span>Free shipping on all orders</span>
          </div>
        </div>
        <div className="ss-trust-item">
          <ShieldCheck size={20} />
          <div>
            <strong>1-Year Brand Warranty</strong>
            <span>100% authentic hardware</span>
          </div>
        </div>
        <div className="ss-trust-item">
          <Zap size={20} />
          <div>
            <strong>Easy 7-Day Returns</strong>
            <span>Quick doorstep replacement</span>
          </div>
        </div>
      </section>
    </main>
  );
}
