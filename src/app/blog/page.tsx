"use client";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import axiosInstance from "@/config/service/axios";

export default function Blogs({ blogs: initialBlogs }: { blogs?: any[] }) {
  const [blogs, setBlogs] = useState<any[]>(initialBlogs && initialBlogs.length > 0 ? initialBlogs : []);
  const { push } = useRouter();

  useEffect(() => {
    // Only fetch if we don't have initial blogs
    if (!initialBlogs || initialBlogs.length === 0) {
      axiosInstance
        .get(`/v1/blog/get-all`)
        .then((response) => {
          if (response.data.success) {
            setBlogs(response.data.data.items || response.data.data);
          }
        })
        .catch(console.error);
    }
  }, [initialBlogs]);

  const handlegotoblog = (id: any) => {
    push(`/blog/blogDetails?id=${id}`);
  };

  if (!blogs || blogs.length === 0) return null;

  return (
    <section id="blogs" className="px-5 md:px-5 lg:px-20 py-5">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="md:text-2xl font-serif lg:text-3xl text-xl font-bold">
            Top Blogs That Inspire
          </h2>
          <p className="text-muted-foreground font-sans text-md mb-2 mt-2 hidden md:block">
            Explore tips, trends, and ideas for styling your home with tiles.
          </p>
        </div>
        {blogs?.length > 2 && (
          <Button
            onClick={() => push("/blog/viewAllBlogs")}
            variant="outline"
            className="text-sm mt-2 cursor-pointer hidden md:flex border border-muted-foreground bg-transparent"
          >
            <div className="flex items-center gap-2">
              <span>View All</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </Button>
        )}
      </div>
      
      <div className="grid md:grid-cols-2 gap-12">
        {blogs?.slice(0, 2).map((blog, i) => (
          <div key={i} className="border-none rounded-lg overflow-hidden gap-6">
            {blog.primary_image ? (
              <img
                src={blog.primary_image}
                alt={blog.title}
                className="w-full object-cover w-[616px] h-[400px] rounded-[16px]"
              />
            ) : (
              <div className="w-full w-[616px] h-[400px] rounded-[16px] bg-gray-100 flex items-center justify-center">
                <span className="text-gray-400">No Image</span>
              </div>
            )}
            <div className="py-4">
              <p className="text-base text-muted-foreground mb-2 font-sans flex flex-wrap items-center gap-4">
                <span>
                  By <span className="text-primary">{blog.author || "Admin"}</span>
                </span>
                
                <span className="hidden md:inline text-muted-foreground/40">|</span>

                <span className="text-muted-foreground">
                  {blog.read_time ? `${blog.read_time} min read` : "5 min read"}
                </span>

                {blog.views !== undefined && (
                  <>
                    <span className="hidden md:inline text-muted-foreground/40">|</span>
                    <span className="hidden md:inline">Views: {blog.views}</span>
                  </>
                )}
              </p>

              <h3 className="font-bold text-lg mb-2 line-clamp-2 font-sans">
                {blog.title}
              </h3>
              <p className="text-md text-foreground font-medium mb-1 line-clamp-2 font-mono">
                {blog.sub_title || blog.description}
              </p>

              <Button
                variant="link"
                onClick={() => handlegotoblog(blog.id)}
                className="p-0 text-primary text-md underline cursor-pointer"
              >
                Continue Reading →
              </Button>
            </div>
          </div>
        ))}
      </div>
      
      {blogs?.length > 2 && (
        <div className="flex justify-center mt-6">
          <Button
            onClick={() => push("/blog/viewAllBlogs")}
            variant="outline"
            className="text-sm cursor-pointer md:hidden border border-muted-foreground"
          >
            <div className="flex items-center gap-2">
              <span>View All</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </Button>
        </div>
      )}
    </section>
  );
}
