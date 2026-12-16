// Describes every list the admin can add, edit and delete. The forms and the save code are built from this.
export type FType = "text" | "slug" | "textarea" | "lines" | "number" | "select" | "toggle" | "image" | "date";
export type EField = { name: string; label: string; type: FType; required?: boolean; options?: string[]; help?: string; nullable?: boolean };
export type Entity = { key: string; table: string; title: string; singular: string; titleCol: string; listCols: [string, string][]; fields: EField[]; hasSlug?: boolean };

const pub: EField = { name: "is_published", label: "Show on the website", type: "toggle" };
const sort: EField = { name: "sort_order", label: "Order (small number shows first)", type: "number" };

export const ENTITIES: Record<string, Entity> = {
  services: {
    key: "services", table: "services", title: "Services", singular: "service", titleCol: "title", hasSlug: true,
    listCols: [["summary", "Short description"]],
    fields: [
      { name: "title", label: "Service name", type: "text", required: true },
      { name: "slug", label: "Page address (leave empty to make it from the name)", type: "slug" },
      { name: "summary", label: "Short description (shown on cards)", type: "textarea" },
      { name: "details", label: "Full description", type: "textarea" },
      { name: "includes", label: "What is included (one point per line)", type: "lines" },
      { name: "who_for", label: "Who it is for (one point per line)", type: "lines" },
      { name: "image_url", label: "Picture (optional)", type: "image" },
      pub, sort,
    ],
  },
  courses: {
    key: "courses", table: "courses", title: "Courses", singular: "course", titleCol: "title", hasSlug: true,
    listCols: [["category", "Category"], ["price_inr", "Fee (₹)"], ["duration_days", "Days"]],
    fields: [
      { name: "title", label: "Course name", type: "text", required: true },
      { name: "slug", label: "Page address (leave empty to make it from the name)", type: "slug" },
      { name: "category", label: "Category", type: "select", options: ["Website Development", "Software Development", "AI Video Making", "Digital Marketing", "AI Tools & Automation"] },
      { name: "summary", label: "Short description (shown on the course card)", type: "textarea" },
      { name: "description", label: "Full description", type: "textarea" },
      { name: "price_inr", label: "Course fee in ₹ (0 = free)", type: "number" },
      { name: "duration_days", label: "Course length in days (the certificate can be requested after this)", type: "number", nullable: true },
      { name: "starts_on", label: "Batch start date (optional; empty = starts on the day the student is enrolled)", type: "date" },
      { name: "level", label: "Level", type: "select", options: ["Beginner", "Intermediate", "Advanced"] },
      { name: "mode", label: "Mode (online, offline, both)", type: "text" },
      { name: "language", label: "Language", type: "text" },
      { name: "schedule_text", label: "Class schedule (for example: Sat and Sun, 8 to 9:30 pm)", type: "textarea" },
      { name: "seats", label: "Seats (empty = not limited)", type: "number", nullable: true },
      { name: "what_you_learn", label: "What you will learn (one point per line)", type: "lines" },
      { name: "requirements", label: "Requirements (one point per line)", type: "lines" },
      { name: "who_for", label: "Who this course is for (one point per line)", type: "lines" },
      { name: "syllabus", label: "Syllabus summary shown on the course page (one module per line)", type: "textarea" },
      { name: "thumbnail_url", label: "Course picture", type: "image" },
      pub, sort,
    ],
  },
  portfolio: {
    key: "portfolio", table: "portfolio_projects", title: "Portfolio", singular: "project", titleCol: "title", hasSlug: true,
    listCols: [["category", "Category"], ["kind", "Type"]],
    fields: [
      { name: "title", label: "Project name", type: "text", required: true },
      { name: "slug", label: "Page address (leave empty to make it from the name)", type: "slug" },
      { name: "category", label: "Category", type: "text" },
      { name: "kind", label: "Type", type: "select", options: ["live", "in_progress", "sample"], required: true },
      { name: "summary", label: "Short description", type: "textarea" },
      { name: "problem", label: "The problem", type: "textarea" },
      { name: "solution", label: "What was done", type: "textarea" },
      { name: "tools", label: "Tools used (one per line)", type: "lines" },
      { name: "deliverables", label: "What was delivered (one per line)", type: "lines" },
      { name: "image_url", label: "Screenshot or picture", type: "image" },
      { name: "live_url", label: "Link to the live project (optional, starts with https://)", type: "text" },
      pub, sort,
    ],
  },
  testimonials: {
    key: "testimonials", table: "testimonials", title: "Testimonials", singular: "testimonial", titleCol: "name",
    listCols: [["role", "Role"]],
    fields: [
      { name: "name", label: "Person's name", type: "text", required: true },
      { name: "role", label: "Role or business", type: "text" },
      { name: "quote", label: "What they said (only real reviews)", type: "textarea", required: true },
      { name: "photo_url", label: "Photo (optional)", type: "image" },
      pub, sort,
    ],
  },
  sessions: {
    key: "sessions", table: "session_tiers", title: "Book a session", singular: "session", titleCol: "title",
    listCols: [["duration_label", "Time"], ["price_inr", "Price (₹)"]],
    fields: [
      { name: "title", label: "Session name", type: "text", required: true },
      { name: "duration_label", label: "Time (for example: 1 hour)", type: "text", required: true },
      { name: "price_inr", label: "Price in ₹", type: "number", nullable: true },
      { name: "description", label: "Short description", type: "textarea" },
      { name: "features", label: "What is included (one point per line)", type: "lines" },
      { name: "is_active", label: "Show on the website", type: "toggle" },
      sort,
    ],
  },
  blog: {
    key: "blog", table: "blog_posts", title: "Blog", singular: "post", titleCol: "title", hasSlug: true,
    listCols: [["excerpt", "Summary"]],
    fields: [
      { name: "title", label: "Post title", type: "text", required: true },
      { name: "slug", label: "Page address (leave empty to make it from the title)", type: "slug" },
      { name: "excerpt", label: "Short summary", type: "textarea" },
      { name: "body", label: "Post text (blank line between paragraphs; start a line with ## for a heading)", type: "textarea", required: true },
      { name: "cover_url", label: "Cover picture", type: "image" },
      pub,
    ],
  },
};
export const publishedCol = (e: Entity) => (e.fields.find((f) => f.name === "is_published" || f.name === "is_active")?.name ?? null);
export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70) || "item";
