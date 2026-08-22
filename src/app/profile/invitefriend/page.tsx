"use client";
import { useState } from "react";
import { Copy, Mail, MessageCircle, UsersRound, ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

export default function InviteFriend() {
  const [copied, setCopied] = useState(false);
  const link = process.env.NEXT_PUBLIC_FRONTEND_PATH || "https://buildmart.com";

  const handleCopy = () => {
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleEmailShare = () => {
    const subject = encodeURIComponent("Discover Premium Tiles at BuildMart");
    const body = encodeURIComponent(`Hi,\n\nI thought you might be interested in BuildMart for your home construction needs. They have an amazing collection of premium tiles.\n\nCheck it out here: ${link}`);
    window.open(`https://mail.google.com/mail/?view=cm&fs=1&su=${subject}&body=${body}`, "_blank");
  };

  const handleChatShare = () => {

    const text = encodeURIComponent(
      `Hi, check out BuildMart!\n${link}\n`
    );
    window.open(`https://wa.me/?text=${text}`, "_blank");
  };


  const router = useRouter();

  return (
    <>
      <section className="bg-white relative w-full h-[485px] lg:h-[481px] rounded-lg">

        <div className=" flex flex-col  p-5 ">
          <h2 className="text-lg text-mono font-bold mb-4 lg:block hidden">Invite a Friend</h2>
          <div className="w-full border-t border-border-border mb-6 lg:block hidden" />

          <div className="flex flex-col  items-center justify-center text-center space-y-4">
            <div className="bg-primary p-4 rounded-full">
              <UsersRound size={54} className=" text-primary text-white" />
            </div>

            <div>
              <h3 className="text-xl font-semibold text-mono ">Refer a Friend</h3>
              <p className="text-sm text-sans text-muted-foreground mt-1 max-w-lg">
                Help friends discover our premium tile collection. Share our platform so they can browse quality tiles and take advantage of our special offers.
              </p>
            </div>

            <div className="flex items-center  bg-muted w-[300px] justify-between border border-border-border rounded-lg px-4 py-2 max-w-lg">
              <span className=" text-sm truncate">{link}</span>
              <button
                onClick={handleCopy}
                className="text-primary cursor-pointer font-medium hover:text-primary/90 flex items-center gap-1"
              >
                <Copy className="w-4 h-4" />
                {copied ? "Copied" : "Copy"}
              </button>
            </div>

            <div className="flex items-center justify-center gap-2 text-gray-500">
              <div className="h-px w-34 bg-muted"></div>
              <span className="text-sm">or</span>
              <div className="h-px w-34 bg-muted"></div>
            </div>
            <div>
              <p className="text-lg font-semibold mt-1 text-mono max-w-lg">Share directly through</p>
            </div>

            <div className="flex items-center justify-center gap-6">
              <button
                onClick={handleEmailShare}
                className="bg-orange-100 p-3 rounded-full hover:bg-orange-200 transition cursor-pointer"
              >
                <Mail className="w-5 h-5 text-primary" />
              </button>
              <button
                onClick={handleChatShare}
                className="bg-orange-100 p-3 rounded-full hover:bg-orange-200 transition cursor-pointer"
              >
                <MessageCircle className="w-5 h-5 text-primary" />
              </button>

            </div>
          </div>
        </div>
      </section>
    </>
  );
}

