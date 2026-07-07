export type CompetitorExtractionSummary = {
  title: string | null;
  description: string | null;
  services: string[];
  cta: string[];
  reviews: {
    hasReviewSection: boolean;
    hasAggregateRating: boolean;
    ratingValue: number | null;
    reviewCount: number | null;
  };
  rating: number | null;
  faq: { question: string; answer: string }[];
  schemaTypes: string[];
  phones: string[];
  emails: string[];
  socialLinks: Record<string, string[]>;
  hasGoogleMaps: boolean;
  hasForms: boolean;
  hasOnlineBooking: boolean;
  hasBeforeAfter: boolean;
  hasPrices: boolean;
  ssl: boolean;
  advantages: string[];
  disadvantages: string[];
};

export type ComparisonRow = {
  criterion: string;
  ours: string;
  competitor: string;
  winner: "ours" | "competitor" | "tie";
};
