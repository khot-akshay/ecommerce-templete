"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ReactNode, FormEvent } from "react";
import { Loader2 } from "lucide-react"; // ✅ from lucide-react
import clsx from "clsx";

interface CommonDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children?: ReactNode;
  onSubmit?: (e: FormEvent<HTMLFormElement>) => void;
  submitLabel?: string;
  hideFooter?: boolean;
  loading?: boolean;
  className?: string;
  widthClass?:string
}


export default function CommonDialog({
  open,
  onOpenChange,
  title,
  children,
  onSubmit,
  submitLabel = "Submit",
  hideFooter = false,
  loading = false, // ✅ default false
  className = "", // ✅ default empty
  widthClass="md:w-4xl"

}: CommonDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={clsx(
        "m-0 p-6 rounded-xl border-none bg-white w-[95vw] sm:max-w-none max-w-none", // responsive width defaults
        className,widthClass // allow overrides per usage
      )}>
        <DialogHeader className="border-b pb-4">
          <div className="flex items-center justify-between">
            <DialogTitle>{title}</DialogTitle>
          </div>
        </DialogHeader>

        {onSubmit ? (
          <form onSubmit={(e) => { e.preventDefault(); onSubmit(e); }} className="mt-4 space-y-4">
            {children}

            {!hideFooter && (
              <DialogFooter className="flex flex-col sm:flex-row gap-3 mt-6">
                <Button
                  type="submit"
                  variant="destructive"
                  disabled={loading}
                  className="w-full cursor-pointer bg-primary hover:bg-primary/90 text-white font-medium flex items-center justify-center"
                >
                  {loading && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {loading ? "Processing..." : submitLabel}
                </Button>
              </DialogFooter>
            )}
          </form>
        ) : (
          <div className="mt-4 space-y-4">
            {children}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

