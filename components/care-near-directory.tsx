"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type Ref } from "react";
import Image from "next/image";
import DistrictHealthMap from "@/components/district-health-map";
import { clinicsData, type Clinic, type PublishedSchedule, type TimeRange, type Weekday } from "@/data/clinics";
import { getClinicStatus, type ClinicStatus } from "@/lib/clinic-hours";
import { translations, type Language } from "@/lib/translations";

const statusStyles: Record<ClinicStatus, string> = {
  open: "status-open",
  closed: "status-closed",
  "needs-confirmation": "status-unknown",
};

const weekdays: readonly Weekday[] = [
  "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
];

type ClinicId = keyof typeof translations.en.clinicIntros;

function formatTime(time: string, language: Language) {
  const [hours, minutes] = time.split(":").map(Number);
  if (language === "en") {
    return new Intl.DateTimeFormat("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "UTC",
    }).format(new Date(Date.UTC(2020, 0, 1, hours, minutes)));
  }

  const displayHour = hours % 12 || 12;
  const period = hours < 6
    ? "அந்தி"
    : hours < 12
      ? "காலை"
      : hours < 17
        ? "மதியம்"
        : hours < 21
          ? "மாலை"
          : "இரவு";
  return `${period} ${displayHour}:${String(minutes).padStart(2, "0")}`;
}

function formatRanges(ranges: readonly TimeRange[], language: Language) {
  if (ranges.length === 0) return language === "ta" ? "மூடப்பட்டது" : "Closed";
  return ranges
    .map((range) => `${formatTime(range.opensAt, language)} – ${formatTime(range.closesAt, language)}`)
    .join(" · ");
}

function ScheduleRows({ schedule, language }: { schedule: PublishedSchedule; language: Language }) {
  if (!schedule.weekly) return null;
  const t = translations[language];

  return (
    <dl className="schedule-list">
      {weekdays.map((day) => {
        const ranges = schedule.weekly?.[day];
        const isClosed = ranges?.length === 0;
        const isPublished = ranges !== undefined;

        return (
          <div className={`schedule-row${isClosed ? " schedule-row-closed" : ""}${ranges && ranges.length > 1 ? " schedule-row-multi" : ""}`} key={day}>
            <dt>{translations[language].weekdayLabels[day]}</dt>
            <dd>
              {!isPublished ? (
                <span className="schedule-unpublished">{t.notPublished}</span>
              ) : isClosed ? (
                <span className="schedule-closed">{t.closed}</span>
              ) : (
                <span className="schedule-sessions">
                  {ranges.map((range) => (
                    <span className="schedule-session" key={`${range.opensAt}-${range.closesAt}`}>
                      {formatTime(range.opensAt, language)} – {formatTime(range.closesAt, language)}
                    </span>
                  ))}
                </span>
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

function DoctorDetails({ doctor, language }: {
  doctor: Clinic["doctors"][number];
  language: Language;
}) {
  const t = translations[language];
  const schedule = doctor.consultationHours;
  const specialtyKey = doctor.name as keyof typeof t.doctorSpecialties;
  const displayName = language === "ta"
    ? translations.ta.doctorNames[doctor.name as keyof typeof translations.ta.doctorNames]
    : null;
  const specialty = doctor.specialization ? t.doctorSpecialties[specialtyKey] || doctor.specialization : null;
  const activeDays = schedule.weekly
    ? weekdays.filter((day) => (schedule.weekly?.[day]?.length ?? 0) > 0)
    : [];
  const ranges = activeDays.flatMap((day) => schedule.weekly?.[day] ?? []);
  const uniqueRanges = (matches: (hour: number) => boolean) => {
    const seen = new Set<string>();
    return ranges.filter((range) => {
      const key = `${range.opensAt}-${range.closesAt}`;
      if (!matches(Number(range.opensAt.slice(0, 2))) || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };
  const morning = uniqueRanges((hour) => hour < 12);
  const afternoon = uniqueRanges((hour) => hour >= 12 && hour < 17);
  const evening = uniqueRanges((hour) => hour >= 17);

  return (
    <section className="doctor-entry" aria-label={displayName?.value ?? doctor.name}>
      <div className="doctor-heading">
        <h4 className="doctor-name">{displayName?.value ?? doctor.name}</h4>
        {specialty && <p className="doctor-specialty">{specialty}</p>}
      </div>
      <dl className="doctor-timing-grid">
        <div><dt>{t.consultationDays}</dt><dd>{activeDays.length ? activeDays.map((day) => translations[language].weekdayLabels[day]).join(" · ") : t.notPublished}</dd></div>
        <div><dt>{t.morning}</dt><dd>{morning.length ? formatRanges(morning, language) : t.notPublished}</dd></div>
        {afternoon.length > 0 && <div><dt>{t.afternoon}</dt><dd>{formatRanges(afternoon, language)}</dd></div>}
        <div><dt>{t.evening}</dt><dd>{evening.length ? formatRanges(evening, language) : t.notPublished}</dd></div>
      </dl>
    </section>
  );
}

function ClinicLogo({ clinic, language }: { clinic: Clinic; language: Language }) {
  const [unavailable, setUnavailable] = useState(!clinic.logoUrl);
  const t = translations[language];
  const logoAlt = t.clinicLogoAlt[clinic.id as ClinicId];

  return (
    <span className={`clinic-logo-frame${clinic.id === "ag-clinic" && (!clinic.logoUrl || unavailable) ? " clinic-logo-frame-ag" : ""}`}>
      {clinic.logoUrl && !unavailable ? (
        <Image
          className="clinic-logo-image"
          src={clinic.logoUrl}
          alt={logoAlt}
          width={160}
          height={64}
          loading={clinic.id === "dr-mohans-diabetes-centre-thanjavur" ? "eager" : undefined}
          onError={() => setUnavailable(true)}
        />
      ) : clinic.id === "ag-clinic" ? (
        <svg className="clinic-logo-placeholder-ag" viewBox="0 0 56 56" role="img" aria-label="AG Clinic generic placeholder, not an official logo">
          <rect x="1" y="1" width="54" height="54" rx="14" fill="#202522" />
          <circle cx="28" cy="15" r="8" fill="#65C99A" />
          <path d="M28 10v10M23 15h10" stroke="#202522" strokeWidth="2.4" strokeLinecap="round" />
          <text x="28" y="44" textAnchor="middle" fill="#65C99A" fontFamily="Arial, sans-serif" fontSize="20" fontWeight="700" letterSpacing="-1">AG</text>
        </svg>
      ) : (
        <svg className="clinic-logo-placeholder" viewBox="0 0 48 48" role="img" aria-label={`${logoAlt} — ${t.verifiedLogoUnavailable}`}>
          <rect x="1" y="1" width="46" height="46" rx="13" fill="#202522" />
          <path d="M21 11h6v10h10v6H27v10h-6V27H11v-6h10z" fill="#65c99a" />
        </svg>
      )}
    </span>
  );
}

function ClinicSlide({ clinic, index, language, now, slideRef }: {
  clinic: Clinic;
  index: number;
  language: Language;
  now: Date | null;
  slideRef?: Ref<HTMLElement>;
}) {
  const t = translations[language];
  const status = now ? getClinicStatus(clinic, now) : "needs-confirmation";
  const website = clinic.sourceUrls[0];

  return (
    <article ref={slideRef} className="clinic-slide" aria-roledescription="slide" aria-label={`${t.slide} ${index + 1} ${t.of} ${clinicsData.length}`}>
      <header className="slide-header">
        <div className="slide-heading-copy">
          <p className="slide-kicker">{t.clinicNumber} {String(index + 1).padStart(2, "0")}</p>
          <div className={`clinic-brand-heading${clinic.id === "ag-clinic" ? " clinic-brand-heading-ag" : ""}`}>
            <ClinicLogo clinic={clinic} language={language} />
            <h3 className="clinic-name">{t.clinicNames[clinic.id as ClinicId]}</h3>
          </div>
          <div className="clinic-intro">
            <h4 className="clinic-intro-heading">{t.introLabel}:</h4>
            <p className="clinic-intro-copy">{translations[language].clinicIntros[clinic.id as ClinicId]}</p>
          </div>
        </div>
      </header>

      <section className="slide-section services-section">
        <h4 className="detail-label">{t.specialtiesLabel}</h4>
        <p className="service-copy">{translations[language].clinicServices[clinic.id as ClinicId] ?? t.noSpecialties}</p>
      </section>

      <section className="slide-section doctors-section" aria-labelledby={`doctors-${clinic.id}`}>
        <h4 className="detail-label section-title" id={`doctors-${clinic.id}`}>{t.doctors}</h4>
        {clinic.doctors.length > 0 ? (
          <div className="doctor-list">
            {clinic.doctors.map((doctor) => <DoctorDetails key={doctor.name} doctor={doctor} language={language} />)}
          </div>
        ) : (
          <p className="detail-copy detail-muted">{t.noDoctors}</p>
        )}
        {clinic.generalConsultationHours.weekly && (
          <div className="published-consultation">
            <h4 className="doctor-name">{t.publishedConsultation}</h4>
            <ScheduleRows schedule={clinic.generalConsultationHours} language={language} />
          </div>
        )}
      </section>

      <section className="slide-section location-section" aria-labelledby={`location-${clinic.id}`}>
        <div className="location-heading">
          <h4 className="detail-label section-title" id={`location-${clinic.id}`}>{t.address}</h4>
          <span className="location-city">{t.location}</span>
        </div>
        {clinic.address.value ? (
          <>
            <p className="address-copy">{t.clinicAddresses[clinic.id as ClinicId]}</p>
            {language === "ta" && <p className="address-translation-note">{t.addressTransliterationNote}</p>}
          </>
        ) : (
          <p className="address-copy detail-muted">{t.noAddress}</p>
        )}
        {clinic.mapsSearchUrl && (
          <a className="directions-link" href={clinic.mapsSearchUrl} target="_blank" rel="noopener noreferrer">
            {t.directions}<span aria-hidden="true">↗</span>
          </a>
        )}
      </section>

      <section className="slide-section availability-section" aria-labelledby={`availability-${clinic.id}`}>
        <div className="availability-heading">
          <h4 className="detail-label section-title" id={`availability-${clinic.id}`}>{t.clinicHours}</h4>
          <span className={`status-badge ${statusStyles[status]}`} aria-live="polite">
            <span className="status-dot" aria-hidden="true" />
            {status === "open" ? t.open : status === "closed" ? t.closed : t.needsConfirmation}
          </span>
        </div>
        {clinic.clinicHours.weekly ? (
          <ScheduleRows schedule={clinic.clinicHours} language={language} />
        ) : (
          <p className="detail-copy detail-muted">{t.needsConfirmation}</p>
        )}
        <p className="availability-note">{t.clinicHoursNote}</p>
      </section>

      <footer className="slide-links">
        <a className="website-link" href={website} target="_blank" rel="noopener noreferrer">
          <span>{t.website}</span><span className="external-link-icon" aria-hidden="true">↗</span>
        </a>
        {clinic.phone ? (
          <a className="phone-link" href={`tel:${clinic.phone.replace(/[^+\d]/g, "")}`}>
            <svg className="phone-link-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7.2 3.5 9.8 3l1.6 4.1-1.7 1.2c.8 1.8 2.1 3.1 3.9 3.9l1.2-1.7 4.1 1.6-.5 2.6c-.2 1.1-1.2 1.9-2.3 1.9C10.2 16.6 7.4 13.8 7.4 8c0-1.1.7-2.1 1.8-2.3l-2-.2Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="phone-number">{clinic.phone}</span>
          </a>
        ) : (
          <span className="contact-unavailable"><span aria-hidden="true">☎</span>{t.contactUnavailable}</span>
        )}
      </footer>
    </article>
  );
}

export default function CareNearDirectory() {
  const [language, setLanguage] = useState<Language>("en");
  const [search, setSearch] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [now, setNow] = useState<Date | null>(null);
  const [activeSlideHeight, setActiveSlideHeight] = useState(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const activeSlideRef = useRef<HTMLElement | null>(null);
  const t = translations[language];

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    const updateTime = () => setNow(new Date());
    updateTime();
    const interval = window.setInterval(updateTime, 60_000);
    document.addEventListener("visibilitychange", updateTime);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", updateTime);
    };
  }, []);

  useLayoutEffect(() => {
    const activeSlide = activeSlideRef.current;
    if (!activeSlide) return;

    const updateHeight = () => setActiveSlideHeight(activeSlide.offsetHeight);
    updateHeight();
    const resizeObserver = new ResizeObserver(updateHeight);
    resizeObserver.observe(activeSlide);
    return () => resizeObserver.disconnect();
  }, [activeIndex, language]);

  const filteredClinics = useMemo(() => {
    const normalizedQuery = search.trim().toLocaleLowerCase();
    if (!normalizedQuery) return clinicsData;
    return clinicsData.filter((clinic) => {
      const clinicId = clinic.id as ClinicId;
      const searchableNames = [
        clinic.name,
        translations.ta.clinicNames[clinicId],
        ...clinic.doctors.flatMap((doctor) => [
          doctor.name,
          translations.ta.doctorNames[doctor.name as keyof typeof translations.ta.doctorNames].value,
        ]),
      ];
      return searchableNames.join(" ").toLocaleLowerCase().includes(normalizedQuery);
    });
  }, [search]);

  const moveSlide = (direction: -1 | 1) => {
    setActiveIndex((currentIndex) =>
      (currentIndex + direction + clinicsData.length) % clinicsData.length,
    );
  };

  const goToSlide = (index: number) => {
    setActiveIndex((index + clinicsData.length) % clinicsData.length);
  };

  const updateSearch = (query: string) => {
    setSearch(query);
    const normalizedQuery = query.trim().toLocaleLowerCase();
    if (!normalizedQuery) {
      setActiveIndex(0);
      return;
    }

    const matchIndex = clinicsData.findIndex((clinic) => {
      const clinicId = clinic.id as ClinicId;
      const searchableNames = [
        clinic.name,
        translations.ta.clinicNames[clinicId],
        ...clinic.doctors.flatMap((doctor) => [
          doctor.name,
          translations.ta.doctorNames[doctor.name as keyof typeof translations.ta.doctorNames].value,
        ]),
      ];
      return searchableNames.join(" ").toLocaleLowerCase().includes(normalizedQuery);
    });
    setActiveIndex(matchIndex >= 0 ? matchIndex : 0);
  };

  return (
    <div className="site-shell">
      <a className="skip-link" href="#clinics">{language === "ta" ? "மருத்துவமனைப் பட்டியலுக்குச் செல்" : "Skip to clinics"}</a>
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="#home" aria-label="CareNear home">
            <span className="brand-mark" aria-hidden="true"><span /></span>
            <span>care<span className="brand-accent">near</span></span>
          </a>
          <nav className="main-nav" aria-label={t.menuLabel}>
            <a href="#clinics">{t.navClinics}</a>
            <a href="#about">{t.navAbout}</a>
          </nav>
          <div className="language-switch" role="group" aria-label={t.languageLabel}>
            <button type="button" onClick={() => setLanguage("en")} aria-pressed={language === "en"} className={language === "en" ? "language-active" : ""}>EN</button>
            <span aria-hidden="true" />
            <button type="button" onClick={() => setLanguage("ta")} aria-pressed={language === "ta"} className={language === "ta" ? "language-active" : ""}>தமிழ்</button>
          </div>
        </div>
      </header>

      <main id="home">
        <section className="hero-section" aria-labelledby="hero-title">
          <div className="hero-inner">
            <div className="hero-content">
              <p className="eyebrow"><span className="eyebrow-line" />{t.heroEyebrow}</p>
              <p className="location-label"><span className="location-pin" aria-hidden="true">⌖</span>{t.location}</p>
              <h1 id="hero-title">{t.heroTitle.split("\n").map((line) => <span key={line}>{line}<br /></span>)}</h1>
              <p className="hero-description">{t.heroDescription}</p>
              <form className="search-form hero-search" role="search" onSubmit={(event) => {
                event.preventDefault();
                document.getElementById("clinics")?.scrollIntoView({ behavior: "smooth" });
              }}>
                <label className="sr-only" htmlFor="clinic-search">{t.searchLabel}</label>
                <span className="search-icon" aria-hidden="true">⌕</span>
                <input id="clinic-search" type="search" value={search} onChange={(event) => updateSearch(event.target.value)} placeholder={t.searchPlaceholder} autoComplete="off" />
                {search && <button className="clear-search" type="button" onClick={() => {
                  updateSearch("");
                }}>{t.clearSearch}</button>}
                <button className="search-button" type="submit">{t.searchButton}<span aria-hidden="true">↗</span></button>
              </form>
            </div>
            <div className="hero-art" aria-hidden="true">
              <div className="art-orbit orbit-outer" />
              <div className="art-orbit orbit-inner" />
              <div className="art-cross"><span /><i /></div>
              <div className="art-caption"><span className="art-caption-dot" />{t.location}</div>
              <div className="art-coordinate">10°47&apos; N<br />79°08&apos; E</div>
            </div>
          </div>
          <div className="hero-bottomline"><span>{t.heroIndex}</span><span>{t.heroPromise}</span></div>
        </section>

        <section className="directory-section" id="clinics" aria-labelledby="directory-title">
          <div className="directory-inner">
            <div className="directory-heading">
              <div>
                <p className="eyebrow"><span className="eyebrow-line" />{t.directoryLabel}</p>
                <h2 id="directory-title">{t.directoryTitle}</h2>
                <p className="section-description">{t.directoryDescription}</p>
              </div>
              <span className="clinic-count">{String(clinicsData.length).padStart(2, "0")} <span>/ {t.allClinics}</span></span>
            </div>

            <p className="results-count" aria-live="polite">{filteredClinics.length} {filteredClinics.length === 1 ? t.resultSingular : t.resultPlural}</p>
            {filteredClinics.length === 0 && <p className="search-feedback" role="status">{t.noResults}</p>}
            <div className="carousel-controls">
              <button type="button" className="carousel-arrow" onClick={() => moveSlide(-1)} aria-label={t.previousClinic}>←</button>
              <div className="slide-indicators" role="group" aria-label={t.slideLabel}>
                {clinicsData.map((clinic, index) => (
                  <button key={clinic.id} type="button" className={`slide-indicator ${index === activeIndex ? "indicator-active" : ""}`} onClick={() => goToSlide(index)} aria-label={`${t.slide} ${index + 1}`} aria-current={index === activeIndex ? "step" : undefined}>
                    <span className="sr-only">{t.slide} {index + 1}</span>
                  </button>
                ))}
              </div>
              <button type="button" className="carousel-arrow" onClick={() => moveSlide(1)} aria-label={t.nextClinic}>→</button>
            </div>
            <div className="carousel-viewport" onTouchStart={(event) => {
              touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
            }} onTouchEnd={(event) => {
              if (!touchStart.current) return;
              const deltaX = event.changedTouches[0].clientX - touchStart.current.x;
              const deltaY = event.changedTouches[0].clientY - touchStart.current.y;
              if (Math.abs(deltaX) > 48 && Math.abs(deltaX) > Math.abs(deltaY)) moveSlide(deltaX < 0 ? 1 : -1);
              touchStart.current = null;
            }}>
              <div
                className="carousel-track"
                style={{
                  height: activeSlideHeight ? `${activeSlideHeight}px` : undefined,
                  transform: `translateX(-${activeIndex * 100}%)`,
                }}
              >
                {clinicsData.map((clinic, index) => (
                  <ClinicSlide
                    key={clinic.id}
                    clinic={clinic}
                    index={index}
                    language={language}
                    now={now}
                    slideRef={index === activeIndex ? activeSlideRef : undefined}
                  />
                ))}
              </div>
            </div>
            <p className="timezone-note">{t.timezoneNote}</p>
          </div>
        </section>
        <DistrictHealthMap
          text={{
            heading: t.districtMapHeading,
            description: t.districtMapDescription,
            searchLabel: t.districtMapSearchLabel,
            searchPlaceholder: t.districtMapSearchPlaceholder,
            all: t.districtMapAll,
            hospitals: t.districtMapHospitals,
            clinics: t.districtMapClinics,
            hospital: t.districtMapHospital,
            clinic: t.districtMapClinic,
            results: t.districtMapResults,
            noResults: t.districtMapNoResults,
            selectPlace: t.districtMapSelectPlace,
            directions: t.districtMapDirections,
            source: t.districtMapSource,
            attribution: t.districtMapAttribution,
            assignedNotice: t.districtMapAssignedNotice,
            assignedOne: t.districtMapAssignedOne,
            category: t.districtMapCategory,
          }}
        />
      </main>

      <footer className="site-footer" id="about">
        <div className="footer-inner">
          <div className="footer-main">
            <a className="brand footer-brand" href="#home" aria-label="CareNear home">
              <span className="brand-mark" aria-hidden="true"><span /></span>
              <span>care<span className="brand-accent">near</span></span>
            </a>
            <p>{t.footerTagline}</p>
          </div>
          <div className="footer-meta"><span>{t.footerLocation}</span><span>{t.footerNote}</span><span>CareNear · {t.location}</span></div>
        </div>
      </footer>
    </div>
  );
}