import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-qr-landing',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="robotics-landing">
      <!-- 1. HERO SECTION -->
      <section class="hero-section" id="home" (mousemove)="onHeroMove($event)" (mouseleave)="resetTilt()">
        <div class="hero-ambient" aria-hidden="true">
          <div class="ambient-glow glow-orange"></div>
          <div class="ambient-glow glow-navy"></div>
          <div class="tech-grid"></div>
        </div>

        <div class="container hero-grid">
          <div class="hero-content">
            <div class="hero-eyebrow">
              <span class="pulse-dot"></span>
              <span>AUTONOMOUS HOSPITALITY ROBOTICS</span>
            </div>

            <h1 class="hero-title">
              Revolutionizing Restaurant Service with
              <span class="accent-text">Smart Robotics</span>
            </h1>

            <p class="hero-subtitle">
              Meet RoboBite, your intelligent autonomous restaurant waiter robot. Delivering food, enhancing customer experiences, and transforming the future of restaurant service.
            </p>

            <div class="hero-actions">
              <a href="#about" class="btn-primary-orange">
                <span>Discover Our Robot</span>
                <span class="btn-arrow">→</span>
              </a>
              <a href="#services" class="btn-outline-navy">
                <span>Explore Our Services</span>
              </a>
            </div>

            <div class="hero-highlights">
              <div class="highlight-item">
                <span class="hl-icon">🧭</span>
                <span>Autonomous SLAM Navigation</span>
              </div>
              <div class="highlight-item">
                <span class="hl-icon">🛡️</span>
                <span>360° Smart Safety Sensors</span>
              </div>
              <div class="highlight-item">
                <span class="hl-icon">🍽️</span>
                <span>Multi-Tray Precision Delivery</span>
              </div>
            </div>
          </div>

          <div class="hero-visual-wrap">
            <div
              class="robot-frame-3d"
              [style.transform]="'rotateX(' + tiltX() + 'deg) rotateY(' + tiltY() + 'deg)'"
            >
              <div class="robot-card">
                <img
                  src="/robobite-hero-robot.jpg"
                  alt="RoboBite Autonomous Restaurant Waiter Robot operating in a modern restaurant"
                  class="hero-robot-img"
                />
                <div class="visual-badge badge-top">
                  <span class="badge-dot"></span>
                  Autonomous Delivery Active
                </div>
                <div class="visual-badge badge-bottom">
                  🤖 RoboBite Mk-I • Smart Waiter Platform
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 2. ABOUT US SECTION -->
      <section class="section-white" id="about">
        <div class="container about-grid">
          <div class="about-visual-col">
            <div class="about-image-frame">
              <img
                src="/robobite-about-robot.jpg"
                alt="RoboBite Autonomous Service Robot chassis and LiDAR sensors"
                class="about-robot-img"
              />
              <div class="about-stat-float">
                <strong>Good Food - Smart Service</strong>
                <span>Human-Centered Robotics Engineering</span>
              </div>
            </div>
          </div>

          <div class="about-content-col">
            <span class="section-tag">ABOUT US</span>
            <h2 class="section-title">About RoboBite</h2>

            <p class="lead-paragraph">
              RoboBite is an innovative robotics project designed to transform the restaurant industry through autonomous mobile technology. Our mission is to improve restaurant efficiency, reduce repetitive tasks, and provide a smarter, faster, and more reliable dining experience.
            </p>

            <p class="body-paragraph">
              Built to work alongside human teams rather than replace them, RoboBite empowers waiters and kitchen staff to focus on warm hospitality, attentive guest care, and culinary excellence—while intelligent automation handles continuous kitchen-to-table delivery with precision.
            </p>

            <div class="mission-pillars">
              <div class="pillar-box">
                <div class="pillar-icon">🤝</div>
                <div>
                  <h4>Staff Support</h4>
                  <p>Relieves servers from heavy trays and repetitive walking routes.</p>
                </div>
              </div>
              <div class="pillar-box">
                <div class="pillar-icon">⚙️</div>
                <div>
                  <h4>Intelligent Automation</h4>
                  <p>Sensor-guided mobility engineered for real dining rooms.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 3. OUR SERVICES SECTION -->
      <section class="section-light" id="services">
        <div class="container">
          <div class="section-header-center">
            <span class="section-tag">OUR SERVICES</span>
            <h2 class="section-title">Smart Services, Smarter Dining</h2>
            <p class="section-lead">
              Purpose-built robotics capabilities engineered to streamline front-of-house restaurant operations from kitchen pass to guest table.
            </p>
          </div>

          <div class="services-grid">
            @for (service of services; track service.title) {
              <article class="service-card">
                <div class="service-icon">{{ service.icon }}</div>
                <h3>{{ service.title }}</h3>
                <p>{{ service.description }}</p>
              </article>
            }
          </div>
        </div>
      </section>

      <!-- 4. QUALITY & PERFORMANCE SECTION -->
      <section class="section-white" id="quality">
        <div class="container">
          <div class="section-header-center">
            <span class="section-tag">QUALITY & PERFORMANCE</span>
            <h2 class="section-title">Built for Quality. Designed for Excellence.</h2>
            <p class="section-lead">
              Every component of RoboBite is engineered for smooth motion, guest safety, and dependable daily restaurant service.
            </p>
          </div>

          <div class="quality-grid">
            @for (point of qualityPoints; track point.title; let idx = $index) {
              <div class="quality-card" [style.animation-delay]="(idx * 0.06) + 's'">
                <div class="quality-icon-wrap">{{ point.icon }}</div>
                <div class="quality-body">
                  <h3>{{ point.title }}</h3>
                  <p>{{ point.detail }}</p>
                </div>
              </div>
            }
          </div>
        </div>
      </section>

      <!-- 5. WHY CHOOSE ROBOBITE SECTION -->
      <section class="section-light" id="why-robobite">
        <div class="container why-wrapper">
          <div class="why-intro">
            <span class="section-tag">WHY CHOOSE ROBOBITE?</span>
            <h2 class="section-title">The Smart Advantage for Modern Hospitality</h2>
            <p class="body-paragraph">
              Restaurants adopting RoboBite deliver memorable, futuristic dining moments while boosting speed, consistency, and team satisfaction.
            </p>
          </div>

          <div class="advantages-grid">
            @for (adv of advantages; track adv.title; let idx = $index) {
              <div class="advantage-card">
                <div class="adv-top">
                  <span class="adv-num">0{{ idx + 1 }}</span>
                  <span class="adv-icon">{{ adv.icon }}</span>
                </div>
                <h3>{{ adv.title }}</h3>
                <p>{{ adv.description }}</p>
              </div>
            }
          </div>
        </div>
      </section>

      <!-- 6. CONTACT US / DEMO SECTION -->
      <section class="section-white" id="contact">
        <div class="container contact-grid">
          <div class="contact-info">
            <span class="section-tag">CONTACT US</span>
            <h2 class="section-title">Bring RoboBite to Your Dining Experience</h2>
            <p class="body-paragraph">
              Interested in exploring RoboBite’s autonomous waiter robot architecture, requesting a live demonstration, or partnering with our robotics engineering team? Reach out to us directly.
            </p>

            <div class="contact-details">
              <div class="contact-row">
                <span class="contact-ico">📍</span>
                <div>
                  <strong>RoboBite Robotics Lab</strong>
                  <span>Smart Hospitality & Autonomous Systems</span>
                </div>
              </div>
              <div class="contact-row">
                <span class="contact-ico">✉️</span>
                <div>
                  <strong>Email Inquiries</strong>
                  <span>hello&#64;robobite-robotics.com</span>
                </div>
              </div>
            </div>
          </div>

          <div class="contact-form-card">
            @if (inquirySent()) {
              <div class="inquiry-success">
                <div class="success-badge">✓</div>
                <h3>Thank You for Reaching Out!</h3>
                <p>Your message has been received by the RoboBite team. We will get back to you shortly.</p>
                <button type="button" class="btn-outline-navy" (click)="resetInquiry()">Send Another Message</button>
              </div>
            } @else {
              <form (ngSubmit)="submitInquiry()" class="contact-form">
                <div class="form-row">
                  <label for="cName">Your Name</label>
                  <input id="cName" name="cName" type="text" [(ngModel)]="contactForm.name" placeholder="Full Name" required />
                </div>
                <div class="form-row">
                  <label for="cEmail">Email Address</label>
                  <input id="cEmail" name="cEmail" type="email" [(ngModel)]="contactForm.email" placeholder="you&#64;restaurant.com" required />
                </div>
                <div class="form-row">
                  <label for="cMsg">Message</label>
                  <textarea id="cMsg" name="cMsg" rows="3" [(ngModel)]="contactForm.message" placeholder="Tell us about your restaurant or inquiry..." required></textarea>
                </div>
                <button
                  type="submit"
                  class="btn-primary-orange full-width"
                  [disabled]="!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.message.trim()"
                >
                  Send Inquiry →
                </button>
              </form>
            }
          </div>
        </div>
      </section>

      <!-- 7. FOOTER SECTION -->
      <footer class="site-footer">
        <div class="container footer-grid">
          <div class="footer-brand-col">
            <div class="footer-brand-row">
              <img src="/robobite-logo.jpg" alt="RoboBite Logo" class="footer-logo" />
              <div>
                <div class="footer-name">Robo<span>Bite</span></div>
                <div class="footer-slogan">Good Food - Smart Service</div>
              </div>
            </div>
            <p class="footer-desc">
              Autonomous restaurant waiter robotics designed to elevate service speed, support hospitality teams, and create unforgettable smart dining experiences.
            </p>
          </div>

          <div class="footer-links-col">
            <h4>Navigation</h4>
            <nav class="footer-nav" aria-label="Footer navigation">
              <a href="#home">Home</a>
              <a href="#about">About Us</a>
              <a href="#services">Services</a>
              <a href="#why-robobite">Why RoboBite</a>
              <a href="#contact">Contact Us</a>
            </nav>
          </div>
        </div>

        <div class="container footer-bottom">
          <p>© 2026 RoboBite Robotics. All rights reserved.</p>
          <p>Autonomous Restaurant Waiter Robot Project</p>
        </div>
      </footer>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      --rb-navy: #0f172a;
      --rb-navy-soft: #1e293b;
      --rb-orange: #f97316;
      --rb-orange-hover: #ea580c;
      --rb-orange-soft: #fff7ed;
      --rb-slate: #475569;
      --rb-bg-light: #f8fafc;
      --rb-border: #e2e8f0;
    }

    .robotics-landing {
      padding-top: 74px;
      background: #ffffff;
      color: var(--rb-navy);
      overflow-x: hidden;
    }

    .container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 0 24px;
    }

    .section-white {
      background: #ffffff;
      padding: 88px 0;
    }

    .section-light {
      background: var(--rb-bg-light);
      padding: 88px 0;
      border-top: 1px solid var(--rb-border);
      border-bottom: 1px solid var(--rb-border);
    }

    .section-tag {
      display: inline-block;
      font-size: 0.75rem;
      font-weight: 800;
      letter-spacing: 0.12em;
      color: var(--rb-orange);
      background: var(--rb-orange-soft);
      border: 1px solid #fed7aa;
      padding: 5px 12px;
      border-radius: 999px;
      margin-bottom: 14px;
    }

    .section-title {
      font-size: clamp(1.75rem, 3vw, 2.45rem);
      font-weight: 900;
      color: var(--rb-navy);
      line-height: 1.2;
      letter-spacing: -0.025em;
      margin-bottom: 16px;
    }

    .section-header-center {
      text-align: center;
      max-width: 680px;
      margin: 0 auto 48px;
    }

    .section-lead {
      font-size: 1.02rem;
      color: var(--rb-slate);
      line-height: 1.65;
    }

    .lead-paragraph {
      font-size: 1.06rem;
      font-weight: 600;
      color: var(--rb-navy-soft);
      line-height: 1.7;
      margin-bottom: 14px;
    }

    .body-paragraph {
      font-size: 0.98rem;
      color: var(--rb-slate);
      line-height: 1.7;
    }

    /* ---------------- 1. HERO SECTION ---------------- */
    .hero-section {
      position: relative;
      background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
      padding: 64px 0 84px;
      border-bottom: 1px solid var(--rb-border);
      overflow: hidden;
    }

    .hero-ambient {
      position: absolute;
      inset: 0;
      pointer-events: none;
    }

    .ambient-glow {
      position: absolute;
      border-radius: 50%;
      filter: blur(80px);
      opacity: 0.35;
    }

    .glow-orange {
      width: 420px;
      height: 420px;
      background: #fed7aa;
      top: -120px;
      right: 5%;
    }

    .glow-navy {
      width: 340px;
      height: 340px;
      background: #e2e8f0;
      bottom: -100px;
      left: -60px;
    }

    .tech-grid {
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(rgba(15, 23, 42, 0.035) 1px, transparent 1px),
        linear-gradient(90deg, rgba(15, 23, 42, 0.035) 1px, transparent 1px);
      background-size: 44px 44px;
      mask-image: linear-gradient(to bottom, black 35%, transparent 100%);
    }

    .hero-grid {
      position: relative;
      z-index: 2;
      display: grid;
      grid-template-columns: 1.05fr 0.95fr;
      align-items: center;
      gap: 48px;
    }

    .hero-eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: #ffffff;
      border: 1px solid var(--rb-border);
      box-shadow: 0 4px 12px rgba(15, 23, 42, 0.05);
      padding: 6px 14px;
      border-radius: 999px;
      font-size: 0.74rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      color: var(--rb-navy);
      margin-bottom: 18px;
    }

    .pulse-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--rb-orange);
      box-shadow: 0 0 0 0 rgba(249, 115, 22, 0.6);
      animation: pulseOrb 2s infinite;
    }

    .hero-title {
      font-size: clamp(2.1rem, 4.1vw, 3.35rem);
      font-weight: 900;
      line-height: 1.12;
      letter-spacing: -0.03em;
      color: var(--rb-navy);
      margin-bottom: 18px;
    }

    .accent-text {
      color: var(--rb-orange);
    }

    .hero-subtitle {
      font-size: 1.05rem;
      color: var(--rb-slate);
      line-height: 1.7;
      margin-bottom: 28px;
      max-width: 560px;
    }

    .hero-actions {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 14px;
      margin-bottom: 28px;
    }

    .btn-primary-orange {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      background: var(--rb-orange);
      color: #ffffff;
      text-decoration: none;
      font-weight: 800;
      font-size: 0.96rem;
      padding: 14px 26px;
      border-radius: 12px;
      box-shadow: 0 10px 24px rgba(249, 115, 22, 0.28);
      transition: transform 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
    }

    .btn-primary-orange:hover:not(:disabled) {
      background: var(--rb-orange-hover);
      transform: translateY(-2px);
      box-shadow: 0 14px 30px rgba(249, 115, 22, 0.36);
    }

    .btn-outline-navy {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: #ffffff;
      color: var(--rb-navy);
      border: 1.5px solid #cbd5e1;
      text-decoration: none;
      font-weight: 800;
      font-size: 0.96rem;
      padding: 13px 24px;
      border-radius: 12px;
      transition: all 0.2s ease;
    }

    .btn-outline-navy:hover {
      border-color: var(--rb-navy);
      background: #f1f5f9;
      transform: translateY(-2px);
    }

    .full-width {
      width: 100%;
    }

    .hero-highlights {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      padding-top: 18px;
      border-top: 1px solid var(--rb-border);
    }

    .highlight-item {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.84rem;
      font-weight: 700;
      color: var(--rb-navy-soft);
    }

    .hero-visual-wrap {
      perspective: 1100px;
    }

    .robot-frame-3d {
      transition: transform 0.18s ease-out;
      transform-style: preserve-3d;
    }

    .robot-card {
      position: relative;
      background: #ffffff;
      padding: 12px;
      border-radius: 24px;
      border: 1px solid var(--rb-border);
      box-shadow: 0 28px 60px rgba(15, 23, 42, 0.12);
    }

    .hero-robot-img {
      width: 100%;
      height: auto;
      display: block;
      border-radius: 16px;
      object-fit: cover;
      aspect-ratio: 16 / 10;
    }

    .visual-badge {
      position: absolute;
      background: rgba(255, 255, 255, 0.95);
      backdrop-filter: blur(8px);
      border: 1px solid var(--rb-border);
      color: var(--rb-navy);
      font-size: 0.78rem;
      font-weight: 800;
      padding: 8px 14px;
      border-radius: 999px;
      box-shadow: 0 10px 24px rgba(15, 23, 42, 0.12);
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }

    .badge-top {
      top: 24px;
      left: 24px;
    }

    .badge-bottom {
      bottom: 24px;
      right: 24px;
      background: var(--rb-navy);
      color: #ffffff;
      border-color: var(--rb-navy);
    }

    .badge-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #10b981;
    }

    /* ---------------- 2. ABOUT SECTION ---------------- */
    .about-grid {
      display: grid;
      grid-template-columns: 0.95fr 1.05fr;
      align-items: center;
      gap: 52px;
    }

    .about-image-frame {
      position: relative;
      background: var(--rb-bg-light);
      padding: 14px;
      border-radius: 24px;
      border: 1px solid var(--rb-border);
      box-shadow: 0 20px 44px rgba(15, 23, 42, 0.08);
    }

    .about-robot-img {
      width: 100%;
      display: block;
      border-radius: 16px;
      object-fit: cover;
    }

    .about-stat-float {
      position: absolute;
      bottom: -16px;
      left: 24px;
      right: 24px;
      background: #ffffff;
      border: 1px solid var(--rb-border);
      border-left: 4px solid var(--rb-orange);
      border-radius: 14px;
      padding: 14px 18px;
      box-shadow: 0 14px 30px rgba(15, 23, 42, 0.1);
    }

    .about-stat-float strong {
      display: block;
      font-size: 0.95rem;
      color: var(--rb-navy);
    }

    .about-stat-float span {
      font-size: 0.8rem;
      color: var(--rb-slate);
    }

    .mission-pillars {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-top: 24px;
    }

    .pillar-box {
      display: flex;
      gap: 12px;
      align-items: flex-start;
      background: var(--rb-bg-light);
      border: 1px solid var(--rb-border);
      border-radius: 14px;
      padding: 16px;
    }

    .pillar-icon {
      font-size: 1.5rem;
      flex-shrink: 0;
    }

    .pillar-box h4 {
      font-size: 0.95rem;
      font-weight: 800;
      color: var(--rb-navy);
      margin-bottom: 4px;
    }

    .pillar-box p {
      font-size: 0.84rem;
      color: var(--rb-slate);
      line-height: 1.5;
    }

    /* ---------------- 3. SERVICES SECTION ---------------- */
    .services-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 20px;
    }

    .service-card {
      background: #ffffff;
      border: 1px solid var(--rb-border);
      border-radius: 20px;
      padding: 28px 22px;
      box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
      transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
    }

    .service-card:hover {
      transform: translateY(-6px);
      border-color: var(--rb-orange);
      box-shadow: 0 20px 40px rgba(15, 23, 42, 0.09);
    }

    .service-icon {
      width: 54px;
      height: 54px;
      border-radius: 14px;
      background: var(--rb-orange-soft);
      border: 1px solid #fed7aa;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.6rem;
      margin-bottom: 18px;
    }

    .service-card h3 {
      font-size: 1.08rem;
      font-weight: 800;
      color: var(--rb-navy);
      margin-bottom: 10px;
    }

    .service-card p {
      font-size: 0.9rem;
      color: var(--rb-slate);
      line-height: 1.6;
    }

    /* ---------------- 4. QUALITY & PERFORMANCE ---------------- */
    .quality-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 20px;
    }

    .quality-card {
      display: flex;
      align-items: flex-start;
      gap: 14px;
      background: var(--rb-bg-light);
      border: 1px solid var(--rb-border);
      border-radius: 18px;
      padding: 22px;
      transition: transform 0.22s ease, background 0.22s ease, box-shadow 0.22s ease;
      animation: fadeUp 0.55s ease both;
    }

    .quality-card:hover {
      background: #ffffff;
      transform: translateY(-4px);
      box-shadow: 0 14px 32px rgba(15, 23, 42, 0.07);
      border-color: #fdba74;
    }

    .quality-icon-wrap {
      width: 46px;
      height: 46px;
      border-radius: 12px;
      background: #ffffff;
      border: 1px solid var(--rb-border);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.35rem;
      flex-shrink: 0;
      box-shadow: 0 4px 10px rgba(15, 23, 42, 0.04);
    }

    .quality-body h3 {
      font-size: 1rem;
      font-weight: 800;
      color: var(--rb-navy);
      margin-bottom: 4px;
    }

    .quality-body p {
      font-size: 0.86rem;
      color: var(--rb-slate);
      line-height: 1.55;
    }

    /* ---------------- 5. WHY CHOOSE ROBOBITE ---------------- */
    .why-intro {
      text-align: center;
      max-width: 680px;
      margin: 0 auto 40px;
    }

    .advantages-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 16px;
    }

    .advantage-card {
      background: #ffffff;
      border: 1px solid var(--rb-border);
      border-radius: 18px;
      padding: 22px 18px;
      box-shadow: 0 8px 22px rgba(15, 23, 42, 0.04);
      transition: transform 0.22s ease, border-color 0.22s ease;
    }

    .advantage-card:hover {
      transform: translateY(-5px);
      border-color: var(--rb-orange);
    }

    .adv-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 14px;
    }

    .adv-num {
      font-family: var(--font-mono);
      font-size: 0.8rem;
      font-weight: 800;
      color: var(--rb-orange);
      background: var(--rb-orange-soft);
      padding: 3px 9px;
      border-radius: 999px;
    }

    .adv-icon {
      font-size: 1.35rem;
    }

    .advantage-card h3 {
      font-size: 0.98rem;
      font-weight: 800;
      color: var(--rb-navy);
      margin-bottom: 8px;
    }

    .advantage-card p {
      font-size: 0.84rem;
      color: var(--rb-slate);
      line-height: 1.55;
    }

    /* ---------------- 6. CONTACT US ---------------- */
    .contact-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 48px;
      align-items: center;
    }

    .contact-details {
      margin-top: 24px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .contact-row {
      display: flex;
      align-items: center;
      gap: 14px;
      background: var(--rb-bg-light);
      border: 1px solid var(--rb-border);
      padding: 14px 18px;
      border-radius: 14px;
    }

    .contact-ico {
      font-size: 1.4rem;
    }

    .contact-row strong {
      display: block;
      font-size: 0.92rem;
      color: var(--rb-navy);
    }

    .contact-row span {
      font-size: 0.84rem;
      color: var(--rb-slate);
    }

    .contact-form-card {
      background: var(--rb-bg-light);
      border: 1px solid var(--rb-border);
      border-radius: 22px;
      padding: 28px;
      box-shadow: 0 14px 36px rgba(15, 23, 42, 0.06);
    }

    .contact-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .form-row {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .form-row label {
      font-size: 0.84rem;
      font-weight: 700;
      color: var(--rb-navy);
    }

    .form-row input,
    .form-row textarea {
      width: 100%;
      padding: 11px 14px;
      border: 1.5px solid #cbd5e1;
      border-radius: 10px;
      background: #ffffff;
      color: var(--rb-navy);
      outline: none;
      transition: border-color 0.15s;
    }

    .form-row input:focus,
    .form-row textarea:focus {
      border-color: var(--rb-orange);
    }

    .inquiry-success {
      text-align: center;
      padding: 24px 12px;
    }

    .success-badge {
      width: 54px;
      height: 54px;
      border-radius: 50%;
      background: #dcfce7;
      color: #166534;
      font-size: 1.6rem;
      font-weight: 900;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 12px;
    }

    .inquiry-success h3 {
      margin-bottom: 8px;
      color: var(--rb-navy);
    }

    .inquiry-success p {
      color: var(--rb-slate);
      margin-bottom: 18px;
      font-size: 0.92rem;
    }

    /* ---------------- 7. FOOTER ---------------- */
    .site-footer {
      background: var(--rb-navy);
      color: #cbd5e1;
      padding: 56px 0 28px;
    }

    .footer-grid {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: 32px;
      padding-bottom: 32px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }

    .footer-brand-col {
      max-width: 420px;
    }

    .footer-brand-row {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 12px;
    }

    .footer-logo {
      width: 48px;
      height: 48px;
      border-radius: 50%;
      object-fit: cover;
      border: 2px solid var(--rb-orange);
    }

    .footer-name {
      font-size: 1.3rem;
      font-weight: 900;
      color: #ffffff;
    }

    .footer-name span {
      color: var(--rb-orange);
    }

    .footer-slogan {
      font-size: 0.78rem;
      font-weight: 700;
      color: #fdba74;
    }

    .footer-desc {
      font-size: 0.88rem;
      color: #94a3b8;
      line-height: 1.65;
    }

    .footer-links-col h4 {
      color: #ffffff;
      font-size: 0.95rem;
      font-weight: 800;
      margin-bottom: 14px;
    }

    .footer-nav {
      display: flex;
      flex-wrap: wrap;
      gap: 18px;
    }

    .footer-nav a {
      color: #cbd5e1;
      text-decoration: none;
      font-size: 0.9rem;
      font-weight: 600;
      transition: color 0.15s;
    }

    .footer-nav a:hover {
      color: var(--rb-orange);
    }

    .footer-bottom {
      padding-top: 22px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      font-size: 0.82rem;
      color: #94a3b8;
    }

    /* ---------------- ANIMATIONS ---------------- */
    @keyframes pulseOrb {
      0% { box-shadow: 0 0 0 0 rgba(249, 115, 22, 0.55); }
      70% { box-shadow: 0 0 0 8px rgba(249, 115, 22, 0); }
      100% { box-shadow: 0 0 0 0 rgba(249, 115, 22, 0); }
    }

    @keyframes fadeUp {
      from { opacity: 0; transform: translateY(16px); }
      to { opacity: 1; transform: translateY(0); }
    }

    /* ---------------- RESPONSIVE ---------------- */
    @media (max-width: 1080px) {
      .services-grid { grid-template-columns: repeat(2, 1fr); }
      .advantages-grid { grid-template-columns: repeat(3, 1fr); }
      .quality-grid { grid-template-columns: repeat(2, 1fr); }
    }

    @media (max-width: 860px) {
      .hero-grid,
      .about-grid,
      .contact-grid {
        grid-template-columns: 1fr;
        gap: 32px;
      }

      .hero-section { padding: 40px 0 60px; }
      .section-white, .section-light { padding: 64px 0; }
      .about-stat-float { position: static; margin-top: 14px; }
      .advantages-grid { grid-template-columns: repeat(2, 1fr); }
    }

    @media (max-width: 580px) {
      .container { padding: 0 16px; }
      .services-grid,
      .quality-grid,
      .advantages-grid,
      .mission-pillars {
        grid-template-columns: 1fr;
      }
      .hero-actions a { width: 100%; }
      .badge-top { top: 18px; left: 18px; font-size: 0.7rem; }
      .badge-bottom { bottom: 18px; right: 18px; font-size: 0.7rem; }
    }
  `]
})
export class QrLandingComponent {
  tiltX = signal<number>(0);
  tiltY = signal<number>(0);
  inquirySent = signal<boolean>(false);

  contactForm = {
    name: '',
    email: '',
    message: ''
  };

  readonly services = [
    {
      icon: '🍽️',
      title: 'Autonomous Food Delivery',
      description: 'Delivers food and orders from the kitchen to customers\' tables automatically.'
    },
    {
      icon: '🧭',
      title: 'Intelligent Navigation',
      description: 'Uses sensors and autonomous navigation technology to move safely through restaurant environments.'
    },
    {
      icon: '🛡️',
      title: 'Smart Obstacle Avoidance',
      description: 'Detects and avoids obstacles while navigating around customers, tables, and staff.'
    },
    {
      icon: '⚡',
      title: 'Efficient Restaurant Operations',
      description: 'Helps restaurant staff focus on customer experience while reducing repetitive delivery tasks.'
    }
  ];

  readonly qualityPoints = [
    {
      icon: '🤖',
      title: 'Reliable autonomous operation',
      detail: 'Engineered for continuous daily shifts with stable power management and dependable task completion.'
    },
    {
      icon: '📍',
      title: 'Accurate navigation and positioning',
      detail: 'Precision localization maps dining zones and stops smoothly at each destination table.'
    },
    {
      icon: '🛟',
      title: 'Safe movement around customers',
      detail: 'Real-time proximity sensing ensures gentle deceleration and courteous yielding in busy aisles.'
    },
    {
      icon: '🍲',
      title: 'Consistent food delivery',
      detail: 'Stabilized multi-tier trays keep dishes balanced and presentable from kitchen pass to guest.'
    },
    {
      icon: '📈',
      title: 'Improved operational efficiency',
      detail: 'Accelerates table turnaround and keeps service flowing seamlessly during peak dining hours.'
    },
    {
      icon: '🚀',
      title: 'Modern robotics technology',
      detail: 'Built on smart embedded sensors, intelligent path planning, and responsive hospitality software.'
    }
  ];

  readonly advantages = [
    {
      icon: '⚡',
      title: 'Faster Service',
      description: 'Direct, automated trips from kitchen to table eliminate unnecessary delivery delays.'
    },
    {
      icon: '🙌',
      title: 'Reduced Staff Workload',
      description: 'Takes over heavy carrying and repetitive trips so staff stay energized for guests.'
    },
    {
      icon: '✨',
      title: 'Improved Customer Experience',
      description: 'Delivers an engaging, memorable, and futuristic dining moment for every guest.'
    },
    {
      icon: '🗺️',
      title: 'Smart Autonomous Navigation',
      description: 'Adapts dynamically to active restaurant layouts with intelligent path planning.'
    },
    {
      icon: '🔬',
      title: 'Innovative Restaurant Technology',
      description: 'Positions modern restaurants at the forefront of smart hospitality automation.'
    }
  ];

  onHeroMove(event: MouseEvent) {
    if (typeof window !== 'undefined' && window.innerWidth < 860) return;
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    this.tiltY.set(Math.round(x * 10));
    this.tiltX.set(Math.round(-y * 8));
  }

  resetTilt() {
    this.tiltX.set(0);
    this.tiltY.set(0);
  }

  submitInquiry() {
    if (!this.contactForm.name.trim() || !this.contactForm.email.trim() || !this.contactForm.message.trim()) {
      return;
    }
    this.inquirySent.set(true);
  }

  resetInquiry() {
    this.contactForm = { name: '', email: '', message: '' };
    this.inquirySent.set(false);
  }
}
