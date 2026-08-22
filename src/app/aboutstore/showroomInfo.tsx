"use client";

import { MapPin, Clock, Phone, Star } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export default function ShowroomInfo() {
  return (
    <section className="w-full py-4 px-4 md:py-4 md:px-10 lg:px-20 bg-primaryForeground">

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6 relative rounded-lg">
        {/* Left Side: Map */}
        <div className="w-full h-[300px] md:h-[400px] lg:h-full rounded-xl overflow-hidden shadow-sm">
          <iframe
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3888.609931772626!2d77.5485842!3d13.0147188!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bae3d6b6c5c9e51%3A0xb3b926f2c11e5439!2sRathod%20Build%20Mart%20Pvt.%20Ltd.!5e0!3m2!1sen!2sin!4v1730717734567!5m2!1sen!2sin"
            width="100%"
            height="100%"
            allowFullScreen
            loading="lazy"
            className="rounded-xl w-full h-full"
          ></iframe>
        </div>

        {/* Right Side: Info Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-4">
          {/* Address */}
          <Card className="shadow-sm bg-muted">
            <CardContent className="p-4 md:p-5">
              <div className="flex flex-col items-start gap-3">
                <div className="bg-white p-2 rounded-lg">
                  <MapPin className="text-primary w-6 h-6 md:w-7 md:h-7" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm md:text-base mb-1">
                    Showroom Address
                  </h3>
                  <p className="text-xs md:text-sm text-muted-foreground leading-relaxed">
                    25/3-34, 1st Stage, Industrial Suburb, Yeshwanthpur,
                    Bengaluru, Karnataka 560022
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Timing */}
          <Card className="shadow-sm bg-muted">
            <CardContent className="p-4 md:p-5">
              <div className="flex flex-col items-start gap-3">
                <div className="bg-white p-2 rounded-lg">
                  <Clock className="text-primary w-6 h-6 md:w-7 md:h-7" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm md:text-base text-gray-800 mb-1">
                    Showroom Timing
                  </h3>
                  <p className="text-xs md:text-sm text-gray-600">Mon–Sat: 10:00 AM – 7:00 PM</p>
                  <p className="text-xs md:text-sm text-gray-600">Sunday: Closed</p>
                  <p className="text-xs md:text-sm text-gray-500 mt-1">
                    Best Time: 11:00 AM – 5:00 PM
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Contact */}
          <Card className="shadow-sm bg-muted">
            <CardContent className="p-4 md:p-5">
              <div className="flex flex-col items-start gap-3">
                <div className="bg-white p-2 rounded-lg">
                  <Phone className="text-primary w-6 h-6 md:w-7 md:h-7" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm md:text-base text-gray-800 mb-1">
                    Showroom Contact
                  </h3>
                  <p className="text-xs md:text-sm text-gray-600">+91 9639396363</p>
                  <p className="text-xs md:text-sm text-gray-600">+91 9874569874</p>
                  <p className="text-xs md:text-sm text-gray-600">
                    info@buildmart.co.in
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Ratings */}
          <Card className="shadow-sm bg-muted">
            <CardContent className="p-4 md:p-5">
              <div className="flex flex-col items-start gap-3">
                <div className="bg-white p-2 rounded-lg">
                  <Star className="text-primary w-6 h-6 md:w-7 md:h-7" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm md:text-base text-gray-800 mb-1">
                    Buildmart Ratings
                  </h3>
                  <div className="flex items-center gap-1 text-yellow-500">
                    {[...Array(4)].map((_, i) => (
                      <Star key={i} fill="currentColor" size={14} className="md:w-4 md:h-4" />
                    ))}
                    <Star size={14} className="text-gray-300 md:w-4 md:h-4" />
                  </div>
                  <p className="text-xs md:text-sm text-gray-600 mt-1">
                    Average Ratings: <strong>4.5 / 5</strong>
                  </p>
                  <p className="text-xs md:text-sm text-gray-500">
                    Customer Reviews: 48,965
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
