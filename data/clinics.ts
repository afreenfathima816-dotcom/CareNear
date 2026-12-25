export type Weekday =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

export type TimeRange = {
  /** 24-hour local time, HH:mm. */
  opensAt: string;
  closesAt: string;
};

export type Verification = "verified" | "needs-confirmation";

export type PublishedSchedule = {
  /** An omitted day has no published hours; an empty array means published closed. */
  weekly: Partial<Record<Weekday, readonly TimeRange[]>> | null;
  verification: Verification;
  sourceUrl: string | null;
  note?: string;
};

export type ClinicDoctor = {
  name: string;
  specialization?: string;
  consultationHours: PublishedSchedule;
};

export type Clinic = {
  id: string;
  name: string;
  phone: string | null;
  logoUrl: string | null;
  address: {
    value: string | null;
    verification: Verification;
    sourceUrl: string | null;
  };
  /** Use only for clinic-level opening/closing status. */
  clinicHours: PublishedSchedule;
  /** Clinic consultation hours published without reliable doctor-level attribution. */
  generalConsultationHours: PublishedSchedule;
  doctors: readonly ClinicDoctor[];
  sourceUrls: readonly string[];
  mapsSearchUrl: string | null;
};

type ClinicRecord = Omit<Clinic, "mapsSearchUrl">;

const unavailableSchedule = (note: string): PublishedSchedule => ({
  weekly: null,
  verification: "needs-confirmation",
  sourceUrl: null,
  note,
});

const mapsSearchUrl = (clinic: ClinicRecord): string | null => {
  const { address } = clinic;
  if (address.verification !== "verified" || !address.value) return null;

  const query = `${clinic.name}, ${address.value}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
};

const clinicRecords: readonly ClinicRecord[] = [
  {
    id: "ag-clinic",
    name: "AG Clinic",
    phone: "+91 96002 05133",
    logoUrl: null,
    address: {
      value:
        "Plot No. 44/45, First Street, Karups Nagar Extn., Opp. To Meenakshi Hospital, New Bus Stand, Thanjavur – 613 005",
      verification: "verified",
      sourceUrl: "https://agclinicthanjavur.com/contact",
    },
    clinicHours: unavailableSchedule(
      "The official pages publish doctor and laboratory schedules, but do not clearly state clinic-wide opening hours.",
    ),
    generalConsultationHours: unavailableSchedule(
      "Doctor consultation timings are recorded individually below; no separate clinic-wide consultation schedule is stated.",
    ),
    doctors: [
      {
        name: "Dr. A. Ganapathy",
        specialization: "General Medicine & Diabetology",
        consultationHours: {
          weekly: {
            monday: [{ opensAt: "10:00", closesAt: "14:30" }],
            tuesday: [{ opensAt: "10:00", closesAt: "14:30" }],
            wednesday: [{ opensAt: "10:00", closesAt: "14:30" }],
            thursday: [{ opensAt: "10:00", closesAt: "14:30" }],
            friday: [{ opensAt: "10:00", closesAt: "14:30" }],
            saturday: [{ opensAt: "10:00", closesAt: "14:30" }],
            sunday: [],
          },
          verification: "verified",
          sourceUrl: "https://agclinicthanjavur.com/contact",
        },
      },
      {
        name: "Dr. AG. Vikram Kumar",
        specialization: "Dermatology & Dermatosurgery",
        consultationHours: {
          weekly: {
            monday: [
              { opensAt: "10:00", closesAt: "14:30" },
              { opensAt: "18:00", closesAt: "21:00" },
            ],
            tuesday: [
              { opensAt: "10:00", closesAt: "14:30" },
              { opensAt: "18:00", closesAt: "21:00" },
            ],
            wednesday: [
              { opensAt: "10:00", closesAt: "14:30" },
              { opensAt: "18:00", closesAt: "21:00" },
            ],
            thursday: [
              { opensAt: "10:00", closesAt: "14:30" },
              { opensAt: "18:00", closesAt: "21:00" },
            ],
            friday: [
              { opensAt: "10:00", closesAt: "14:30" },
              { opensAt: "18:00", closesAt: "21:00" },
            ],
            saturday: [
              { opensAt: "10:00", closesAt: "14:30" },
              { opensAt: "18:00", closesAt: "21:00" },
            ],
            sunday: [],
          },
          verification: "verified",
          sourceUrl: "https://agclinicthanjavur.com/contact",
        },
      },
    ],
    sourceUrls: [
      "https://agclinicthanjavur.com/",
      "https://agclinicthanjavur.com/facilities",
      "https://agclinicthanjavur.com/contact",
    ],
  },
  {
    id: "mask-medical-centre",
    name: "Mask Medical Centre",
    phone: "86184 11242",
    logoUrl: "/clinic-logos/mask-medical-centre.jpeg",
    address: {
      value:
        "1, Thangamuthu Nagar Extn, Opp. Tata Showroom, Thanjavur – 613005",
      verification: "verified",
      sourceUrl: "https://www.maskmedicalcentre.in/",
    },
    clinicHours: {
      weekly: {
        monday: [{ opensAt: "15:00", closesAt: "21:00" }],
        tuesday: [{ opensAt: "15:00", closesAt: "21:00" }],
        wednesday: [{ opensAt: "15:00", closesAt: "21:00" }],
        thursday: [{ opensAt: "15:00", closesAt: "21:00" }],
        friday: [{ opensAt: "15:00", closesAt: "21:00" }],
        saturday: [{ opensAt: "15:00", closesAt: "21:00" }],
        sunday: [{ opensAt: "09:00", closesAt: "17:00" }],
      },
      verification: "needs-confirmation",
      sourceUrl: "https://www.maskmedicalcentre.in/",
      note: "The published weekly table gives Sunday 9:00 AM–5:00 PM, while nearby copy describes special Sunday morning sessions. Confirm Sunday closing time before relying on live status.",
    },
    generalConsultationHours: unavailableSchedule(
      "Clinic-level timings are published, but separate consultation timings for each doctor are not.",
    ),
    doctors: [
      {
        name: "Dr. Kayathri M",
        specialization: "Pulmonology & Allergy",
        consultationHours: unavailableSchedule(
          "Doctor is named on the official site; individual consultation hours are not published.",
        ),
      },
      {
        name: "Dr. Ganesh Varman",
        specialization: "Internal Medicine & Diabetology",
        consultationHours: unavailableSchedule(
          "Doctor is named on the official site; individual consultation hours are not published.",
        ),
      },
    ],
    sourceUrls: ["https://www.maskmedicalcentre.in/"],
  },
  {
    id: "anbu-rheuma-cares",
    name: "Anbu Rheuma Cares",
    phone: "+91 63842 20304",
    logoUrl: "/clinic-logos/anbu-rheuma-cares.png",
    address: {
      value:
        "Gandhi Nagar, Near New Bus Stand Road, Lakshmi Nagar, New Housing Unit, Thanjavur, Tamil Nadu 613005",
      verification: "verified",
      sourceUrl: "https://anburheumacares.com/",
    },
    clinicHours: unavailableSchedule(
      "The source publishes consultation and pharmacy timings, but not clinic-wide opening hours.",
    ),
    generalConsultationHours: {
      weekly: {
        monday: [{ opensAt: "09:00", closesAt: "20:00" }],
        tuesday: [{ opensAt: "09:00", closesAt: "20:00" }],
        wednesday: [{ opensAt: "09:00", closesAt: "20:00" }],
        thursday: [{ opensAt: "09:00", closesAt: "20:00" }],
        friday: [{ opensAt: "09:00", closesAt: "20:00" }],
        saturday: [{ opensAt: "09:00", closesAt: "20:00" }],
        sunday: [],
      },
      verification: "verified",
      sourceUrl: "https://anburheumacares.com/",
      note: "Published as general consultation timings; not treated as clinic opening hours or as an individual doctor's confirmed schedule.",
    },
    doctors: [
      {
        name: "Dr. J.R.S. Vijay Babu",
        specialization: "Rheumatology",
        consultationHours: unavailableSchedule(
          "The official site publishes clinic consultation timings, but does not explicitly attribute them to this doctor.",
        ),
      },
    ],
    sourceUrls: ["https://anburheumacares.com/"],
  },
  {
    id: "vels-dental-clinic",
    name: "Vels Dental Clinic",
    phone: "+91 98948 88736",
    logoUrl: "/clinic-logos/vels-dental-clinic.webp",
    address: {
      value:
        "Anna Nagar Bus Stop, Next to BRS Super Market, Nanjikottai Road, Thanjavur – 613006, Tamil Nadu",
      verification: "verified",
      sourceUrl: "https://velsdental.in/contact.html",
    },
    clinicHours: {
      weekly: {
        monday: [
          { opensAt: "10:00", closesAt: "13:00" },
          { opensAt: "18:00", closesAt: "21:00" },
        ],
        tuesday: [
          { opensAt: "10:00", closesAt: "13:00" },
          { opensAt: "18:00", closesAt: "21:00" },
        ],
        wednesday: [
          { opensAt: "10:00", closesAt: "13:00" },
          { opensAt: "18:00", closesAt: "21:00" },
        ],
        thursday: [
          { opensAt: "10:00", closesAt: "13:00" },
          { opensAt: "18:00", closesAt: "21:00" },
        ],
        friday: [
          { opensAt: "10:00", closesAt: "13:00" },
          { opensAt: "18:00", closesAt: "21:00" },
        ],
        saturday: [
          { opensAt: "10:00", closesAt: "13:00" },
          { opensAt: "18:00", closesAt: "21:00" },
        ],
        sunday: [],
      },
      verification: "verified",
      sourceUrl: "https://velsdental.in/contact.html",
    },
    generalConsultationHours: unavailableSchedule(
      "Clinic timings are published, but no separate general consultation schedule is listed.",
    ),
    doctors: [
      {
        name: "Dr. Balaji Velayutham",
        specialization: "Implantology & Laser Dentistry",
        consultationHours: unavailableSchedule("Individual consultation hours are not published."),
      },
      {
        name: "Dr. E. Eswar",
        specialization: "Oral Surgery & Implantology",
        consultationHours: unavailableSchedule("Individual consultation hours are not published."),
      },
      {
        name: "Dr. M. B. Narayanan",
        specialization: "Periodontics",
        consultationHours: unavailableSchedule("Individual consultation hours are not published."),
      },
      {
        name: "Dr. Yasodharan",
        specialization: "Orthodontics",
        consultationHours: unavailableSchedule("Individual consultation hours are not published."),
      },
      {
        name: "Dr. Kamali Kasinathan",
        specialization: "General Dentistry & Root Canal Treatment",
        consultationHours: unavailableSchedule("Individual consultation hours are not published."),
      },
      {
        name: "Dr. Dimple J",
        specialization: "Pediatric Dentistry",
        consultationHours: unavailableSchedule("Individual consultation hours are not published."),
      },
    ],
    sourceUrls: [
      "https://velsdental.in/contact.html",
      "https://velsdental.in/doctors.html",
    ],
  },
  {
    id: "yazh-pulmo-clinic",
    name: "Yazh Pulmo Clinic",
    phone: "+91 97906 56168",
    logoUrl: "/clinic-logos/yazh-pulmo-clinic.png",
    address: {
      value:
        "178, 9th Cross Street, Cauvery Nagar, New Bus Stand Road (Near Bharath Medicals), Thanjavur – 613005",
      verification: "verified",
      sourceUrl: "https://www.yazhpulmoclinic.com/contact",
    },
    clinicHours: {
      weekly: {
        monday: [{ opensAt: "10:00", closesAt: "20:30" }],
        tuesday: [{ opensAt: "10:00", closesAt: "20:30" }],
        wednesday: [{ opensAt: "10:00", closesAt: "20:30" }],
        thursday: [{ opensAt: "10:00", closesAt: "20:30" }],
        friday: [{ opensAt: "10:00", closesAt: "20:30" }],
        saturday: [{ opensAt: "10:00", closesAt: "20:30" }],
        sunday: [],
      },
      verification: "verified",
      sourceUrl: "https://www.yazhpulmoclinic.com/contact",
    },
    generalConsultationHours: {
      weekly: {
        monday: [
          { opensAt: "13:30", closesAt: "15:00" },
          { opensAt: "17:30", closesAt: "20:30" },
        ],
        tuesday: [
          { opensAt: "13:30", closesAt: "15:00" },
          { opensAt: "17:30", closesAt: "20:30" },
        ],
        wednesday: [
          { opensAt: "13:30", closesAt: "15:00" },
          { opensAt: "17:30", closesAt: "20:30" },
        ],
        thursday: [
          { opensAt: "13:30", closesAt: "15:00" },
          { opensAt: "17:30", closesAt: "20:30" },
        ],
        friday: [
          { opensAt: "13:30", closesAt: "15:00" },
          { opensAt: "17:30", closesAt: "20:30" },
        ],
        saturday: [
          { opensAt: "13:30", closesAt: "15:00" },
          { opensAt: "17:30", closesAt: "20:30" },
        ],
        sunday: [],
      },
      verification: "verified",
      sourceUrl: "https://www.yazhpulmoclinic.com/contact",
      note: "Published clinic consultation hours. The clinic names Dr. T. Mathavi as its consultant, but the page does not explicitly state that every listed consultation slot is her individual schedule.",
    },
    doctors: [
      {
        name: "Dr. T. Mathavi",
        consultationHours: unavailableSchedule(
          "The clinic publishes consultation hours, but does not explicitly assign those hours to Dr. T. Mathavi.",
        ),
      },
    ],
    sourceUrls: ["https://www.yazhpulmoclinic.com/contact"],
  },
  {
    id: "dr-mohans-diabetes-centre-thanjavur",
    name: "Dr. Mohan's Diabetes Centre",
    phone: null,
    logoUrl: "/clinic-logos/dr-mohans-diabetes-centre.png",
    address: {
      value: null,
      verification: "needs-confirmation",
      sourceUrl: null,
    },
    clinicHours: unavailableSchedule(
      "The official Thanjavur location page could not be retrieved for verification; clinic opening hours remain unconfirmed.",
    ),
    generalConsultationHours: unavailableSchedule(
      "The official Thanjavur location page could not be retrieved for verification.",
    ),
    doctors: [],
    sourceUrls: [
      "https://drmohansdiabetes.com/diabetes-centre-locations/tamil-nadu/diabetes-centre-in-thanjavur/",
    ],
  },
];

export const clinicsData: readonly Clinic[] = clinicRecords.map((clinic) => ({
  ...clinic,
  mapsSearchUrl: mapsSearchUrl(clinic),
}));
