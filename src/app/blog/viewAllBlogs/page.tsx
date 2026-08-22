"use client";
import { Button } from "@/components/ui/button";
import axiosInstance from "@/config/service/axios";
import { useEffect, useState } from "react";
import PageSkeleton from "@/components/skeletons/PageSkeleton";
import { useRouter } from "next/navigation";

export default function Blogs() {
  const [blogs, setBlogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(false);

  const fetchData = () => {
    setIsLoading(true);
    axiosInstance
      .get(`/v1/blog/get-all`)
      .then((response) => {
        if (response.data.success) {
          setBlogs(response.data.data.items);
          setIsLoading(false);
        }
      })
      .catch((error) => {
        console.error(error);
        setIsLoading(false);
        setError(true);
      });
  };

  useEffect(() => {
    fetchData();
  }, []);
  const { push, back } = useRouter()
  const handlegotoblog = (id: any) => {
    push(`/blog/blogDetails?id=${id}`)

  }
  return (
    <>
      {isLoading && <PageSkeleton />}
      {!isLoading && (
        <section className="px-5 md:px-5 lg:px-20 py-2 sm:py-5">
          {/* Mobile Title Bar with Back Button */}
          <div className="sticky top-0 z-[60] bg-white flex items-center gap-4 mb-6 md:hidden py-4 border-b border-gray-100 shadow-sm sm:shadow-none -mx-5 px-5">
            <button onClick={() => back()} className="p-1 -ml-1 text-gray-600 hover:text-primary transition-colors">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M15 18L9 12L15 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            <h1 className="text-xl font-bold font-sans text-gray-900">Blog</h1>
          </div>

          <div className="hidden md:flex justify-center items-center mb-6">
            <div className=" text-center">
              <h2 className="md:text-2xl font-serif lg:text-3xl text-xl font-bold">
                Top Blogs That Inspire
              </h2>
              <p className="text-muted-foreground font-sans text-md mb-2 mt-2">
                Explore tips, trends, and ideas for styling your home with tiles.
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-12">
            {blogs.map((blog, i) => (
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
                    <span className="hidden md:inline text-muted-foreground/40">
                      |
                    </span>

                    {/* Date (always visible) */}
                    <span className="text-muted-foreground">{blog.read_time ? `${blog.read_time} min read` : "5 min read"}</span>

                    {blog.views !== undefined && (
                      <>
                        <span className="hidden md:inline text-muted-foreground/40">
                          |
                        </span>
                        <span className="hidden md:inline">Views: {blog.views}</span>
                      </>
                    )}
                  </p>

                  {/* <p className="text-foreground text-xs mb-2">{blog.date} | Views: {blog.views}</p> */}
                  <h3 className="font-bold text-lg mb-2 line-clamp-2 font-sans">
                    {blog.title}
                  </h3>
                  <p className="text-md text-foreground font-medium mb-1 line-clamp-2 font-mono">
                    {blog.sub_title || blog.description}
                  </p>

                  <Button
                    variant="link"
                    onClick={() => handlegotoblog(blog.id)}
                    className="cursor-pointer p-0 text-primary text-md underline"
                  >
                    Continue Reading →
                  </Button>
                </div>
              </div>
            ))}
          </div>

        </section>
      )}
    </>
  );
}
