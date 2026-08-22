"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useController } from "react-hook-form";
import { useDropzone } from "react-dropzone";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Image, Video, FileText, UploadCloud } from "lucide-react";
import ReactPlayer from "react-player";

interface RHFDropZoneProps {
  control: any;
  name: string;
  onFileDrop?: (name: string, files: File[]) => void;
  imgUrl?: string;
  videoUrl?: string;
  pdfUrl?: string;
  disabled?: boolean;
  multiple?: boolean;
  type?: "image" | "video" | "pdf";
}

const RHFDropZone: React.FC<RHFDropZoneProps> = ({
  control,
  name,
  onFileDrop,
  imgUrl,
  videoUrl,
  pdfUrl,
  disabled = false,
  multiple = false,
  type = "image",
}) => {
  const [error, setError] = useState<string | null>(null);
  const [acceptTypes, setAcceptTypes] = useState<any>({});

  const {
    field: { value, onChange },
    fieldState: { error: fieldError },
  } = useController({ name, control });

  useEffect(() => {
    if (type === "video") {
      setAcceptTypes({ "video/mp4": [".mp4"] });
    } else if (type === "pdf") {
      setAcceptTypes({ "application/pdf": [".pdf"] });
    } else {
      setAcceptTypes({
        "image/jpeg": [".jpg", ".jpeg"],
        "image/png": [".png"],
        "image/webp": [".webp"],
      });
    }
  }, [type]);

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (disabled) return;
      setError(null);

      const hasInvalid = acceptedFiles.some(
        (f) =>
          !Object.keys(acceptTypes).some((validType) => f.type === validType)
      );

      if (hasInvalid) {
        setError("Invalid file type. Please upload the correct format.");
        return;
      }

      onChange(multiple ? acceptedFiles : acceptedFiles[0]);
      if (onFileDrop) onFileDrop(name, acceptedFiles);
    },
    [onChange, onFileDrop, name, acceptTypes, multiple, disabled]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: acceptTypes,
    multiple,
    disabled,
  });

  const previewUrl =
    value instanceof File
      ? URL.createObjectURL(value)
      : imgUrl || videoUrl || pdfUrl || "";

  return (
    <div className="w-full">
      <Card
        {...getRootProps()}
        className={`flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-6 cursor-pointer transition-all duration-200 
          ${isDragActive ? "border-primary bg-primary/10" : "border-gray-300 hover:border-primary"}
          ${disabled ? "opacity-60 cursor-not-allowed" : ""}
        `}
      >
        <input {...getInputProps()} />

        {/* Upload Placeholder */}
        {!previewUrl ? (
          <div className="flex flex-col items-center text-center space-y-2">
            <UploadCloud className="w-10 h-10 text-primary" />
            <p className="text-sm text-gray-600">
              Drag & drop or click to upload {type}
            </p>
            <Button variant="secondary" className="bg-primary text-white cursor-pointer hover:bg-primary/90" size="sm" disabled={disabled}>
              Choose {type}
            </Button>
          </div>
        ) : (
          // Preview Section
          <div className="w-full h-56 rounded-lg overflow-hidden flex items-center justify-center">
            {type === "image" && (
              <img
                src={previewUrl}
                alt="Uploaded preview"
                className="object-contain w-full h-full"
              />
            )}
            {type === "video" && (
              <ReactPlayer
                url={previewUrl}
                controls
                width="100%"
                height="100%"
              />
            )}
            {type === "pdf" && (
              <iframe
                src={previewUrl}
                className="w-full h-full"
                title="PDF Preview"
              />
            )}
          </div>
        )}
      </Card>

      {/* Validation & Error Messages */}
      {fieldError && (
        <p className="text-sm text-red-500 mt-2">{fieldError.message}</p>
      )}
      {error && <p className="text-sm text-red-500 mt-2">{error}</p>}
    </div>
  );
};

export default RHFDropZone;
