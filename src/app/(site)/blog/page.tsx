import { PageHead, Empty, wrap } from "@/components/ui";
export const metadata = { title: "Blog | ImHoq" };
export default function Blog() {
  return (
    <>
      <PageHead title="Blog" icon="blog">Tips and guides on web, software, marketing and AI.</PageHead>
      <div className={wrap}><Empty><p className="font-semibold text-ink">No posts yet</p><p className="mt-2">Posts are written and published from the admin dashboard.</p></Empty></div>
    </>
  );
}
