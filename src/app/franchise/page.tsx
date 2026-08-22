"use client";

import React from "react";
import { Users, Headphones, Layers } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import FranchiseForm from "./franchiseform";

const PartnerForm = () => {
  return (
    <>
    <div className="hidden lg:block relative ">
      {/* Background */}
      <div className="absolute h-[530px] inset-0 bg-[url('/franchise.png')] bg-cover bg-center">
        <div className="absolute inset-0 " />
      </div>

      {/* Main content */}
      <div className="absolute  z-10 flex items-center justify-center  p-12 pt-25 pl-20">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Section */}
          <div className="lg:col-span-4 text-white space-y-8">
            <div>
              <h1 className="text-5xl font-bold leading-tight">
                Let&apos;s Partner <br />
                With <span className="text-orange-400">Buildmart</span>
              </h1>
              <p className="mt-4 text-gray-200 max-w-md">
                Join hands with us and grow your business. Be a part of a trusted tile brand with premium
                products, strong customer support, and a proven business model.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 mt-8">
              <div className="flex flex-col items-center text-center space-y-2">
                <div className="rounded-full flex items-center justify-center">
                  <Users className="w-14 h-14 text-white" />
                </div>
                <span className="text-white font-medium text-sm">Trusted by Customers</span>
              </div>

              <div className="flex flex-col items-center text-center space-y-2">
                <div className="rounded-full flex items-center justify-center">
                  <Headphones className="w-14 h-14 text-white" />
                </div>
                <span className="text-white font-medium text-sm">Expert Support & Guidance</span>
              </div>

              <div className="flex flex-col items-center text-center space-y-2">
                <div className="rounded-full flex items-center justify-center">
                  <Layers className="w-14 h-14 text-white" />
                </div>
                <span className="text-white font-medium text-sm">Wide Variety of Materials</span>
              </div>
            </div>
          </div>

          {/* Right Section (Form) */}
          <div className="lg:col-span-8 flex justify-center items-center">
            <FranchiseForm />
          </div>
        </div>

      </div>
    </div>

    <div className="block lg:hidden lg:col-span-8 flex justify-center items-center  ">
                  <FranchiseForm />

    </div>

   {/* <Brands/> */}
    
    </>
  );
};

export default PartnerForm;
