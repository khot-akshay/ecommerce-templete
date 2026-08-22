// components/Footer.tsx
"use client"


import { Mail, Phone, MapPin, Building2 } from "lucide-react"
import Link from "next/link"

export default function Footer() {
  return (
    <footer className="bg-muted hidden lg:block">
      <div className=" mx-auto px-5 sm:px-20 md:px-5 lg:px-20 py-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-10">

        {/* Logo + Description */}
        <div className="lg:col-span-2">
          <a href="/ ">


            <img
              src="/Logo.png"
              alt="BuildMart Logo"
              className="h-8 xs:h-10 md:h-12 lg:h-16 object-contain"
            />
          </a>
          <p className="text-sm text-muted-foreground mt-4 font-sans leading-relaxed">
            The biggest retail showroom for tiles and bath products established by Rathod Build Mart Pvt. Ltd.
            <br />Our Showroom sells more than 1,000 trendy, novel and mind blowing designs.
          </p>
          <div className="flex gap-4 mt-6 text-muted-foreground font-sans">
            <Link href="#" aria-label="Visit our Facebook page"><i className="fab fa-facebook text-xl hover:text-primary" aria-hidden="true"></i></Link>
            <Link href="#" aria-label="Visit our Twitter profile"><i className="fab fa-twitter text-xl hover:text-primary" aria-hidden="true"></i></Link>
            <Link href="#" aria-label="Visit our Instagram profile"><i className="fab fa-instagram text-xl hover:text-primary" aria-hidden="true"></i></Link>
            <Link href="#" aria-label="Visit our LinkedIn profile"><i className="fab fa-linkedin text-xl hover:text-primary" aria-hidden="true"></i></Link>
            <Link href="#" aria-label="Visit our YouTube channel"><i className="fab fa-youtube text-xl hover:text-primary" aria-hidden="true"></i></Link>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-6 xs:grid-cols-3 lg:col-span-3">
          {/* Service */}
          <div>
            <h3 className="font-semibold text-foreground mb-4 font-sans">Service</h3>
            <ul className="space-y-2 text-sm text-muted-foreground font-sans">
              <li><Link href="/needhelp">Need Help?</Link></li>
              {/* <li><Link href="#">Track My Order</Link></li> */}
              <li><Link href="/returns-refunds">Returns & Refunds</Link></li>
              <li><Link href="/faqs">FAQs</Link></li>
              <li><Link href="/aboutstore/contactus">Contact Us</Link></li>
            </ul>
          </div>

          {/* About Us */}
          <div>
            <h3 className="font-semibold text-foreground mb-4 font-sans">About Us</h3>
            <ul className="space-y-2 text-sm text-muted-foreground font-sans">
              {/* <li><Link href="#">Our Story</Link></li> */}
              <li><Link href="/#blogs">Blog</Link></li>
              <li><Link href="/aboutstore">About Store</Link></li>

              {/* <li><Link href="#">Responsibility</Link></li> */}
            </ul>
          </div>

          {/* Products */}
          <div className="">
            <h3 className="font-semibold text-foreground mb-4 font-sans">Products</h3>
            <ul className="space-y-2 text-sm text-muted-foreground font-sans">
              <li><Link href="/ProductList?tab=new">New Arrivals</Link></li>
              <li><Link href="#">Best Sellers</Link></li>
              {/* <li><Link href="#">Sale & Offers</Link></li> */}
              <li><Link href="/#categories">Categories</Link></li>
              <li><Link href="/#brands">Brands</Link></li>
            </ul>
          </div>
        </div>

        {/* Contact */}
        <div>
          <h3 className="font-semibold text-foreground mb-4 font-sans">Contact</h3>
          <ul className="space-y-3 text-sm text-muted-foreground font-sans">
            <li className="flex items-start gap-2"><MapPin size={16} /> 25/3-34, 1st Stage, Industrial Suburb, Yeswanthpur, Bengaluru, Karnataka 560022</li>
            <li className="flex items-center gap-2 cursor-pointer"><Phone size={16} />
              <a href="tel:+919740992204"> +91 9740992204
              </a>
            </li>
            <li className="flex items-center gap-2 cursor-pointer"><Mail size={16} />
              <a
                href="mailto:info@buildmart.com"
                className="hover:text-primary transition-colors"
              >
                info@buildmart.com
              </a>            </li>
            {/* <li className="flex items-center gap-2"><Building2 size={16} /> Become a Franchise</li> */}
          </ul>
        </div>
      </div>



      {/* Bottom Bar */}
      <div className="border-t py-6  text-sm text-muted-foreground text-center flex flex-col md:flex-row items-center justify-between max-w-7xl mx-auto md:px-5 lg:px-20">
        <p>Buildmart © {new Date().getFullYear()}. All Rights Reserved. Designed by <Link href="https://neuromonk.com/" target="_blank" className="hover:text-primary">Neuromonk Infotech</Link></p>
        <div className="flex gap-6 mt-2 md:mt-0">
          <Link href="/privacypolicy" className="hover:text-primary">Privacy Policy</Link>
          <Link href="/termsconditions" className="hover:text-primary">Terms & Conditions</Link>
        </div>
      </div>
    </footer>
  )
}