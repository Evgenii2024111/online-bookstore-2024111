export type Book = {
  id: number;
  title: string;
  author: string;
  priceCents: number;
  stock: number;
  description?: string;
  categoryId?: number;
};

export type Category = {
  id: number;
  name: string;
};

export type Purchase = {
  customerId: number;
  bookId: number;
  qty: number;
  requestKey: string;
};

export type Receipt = {
  orderId: number;
  bookId: number;
  qty: number;
  unitPriceCents: number;
  totalCents: number;
};

export type OrderEventStatusResult = {
  orderId: number;
  status: string;
  eventStatus: 'queued' | 'published' | 'processed';
  publishedAt: string | null;
  processedAt: string | null;
};

export type RankedBook = Book & {
  score: number;
};

export type RecommendationItem = {
  bookId: number;
  reason: string;
  title: string;
  author: string;
  priceCents: number;
  stock: number;
  score: number;
};

export type RecommendationResult = {
  query: string;
  recommendations: RecommendationItem[];
  note?: string;
};

export type Course = {
  id: number;
  courseCode: string;
  courseName: string;
  department?: string;
  instructor?: string;
  term?: string;
};

export type CourseBook = Book & {
  required: boolean;
};

export type Health = {
  status: 'ok';
  d1: 1;
};
