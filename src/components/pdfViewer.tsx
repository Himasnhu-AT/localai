"use client";
import React, { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent } from "@/components/ui/card";
import { Upload, FileText, X } from "lucide-react";

export function PDFViewerAndUpload() {
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files) {
      const newFiles = Array.from(files).filter(
        (file) =>
          file.type === "application/pdf" &&
          !uploadedFiles.some(
            (existingFile) => existingFile.name === file.name,
          ),
      );

      setUploadedFiles((prev) => [...prev, ...newFiles]);

      if (newFiles.length > 0) {
        setSelectedFile(newFiles[0]);
      }
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();

    const files = event.dataTransfer.files;
    const pdfFiles = Array.from(files).filter(
      (file) =>
        file.type === "application/pdf" &&
        !uploadedFiles.some((existingFile) => existingFile.name === file.name),
    );

    setUploadedFiles((prev) => [...prev, ...pdfFiles]);

    if (pdfFiles.length > 0) {
      setSelectedFile(pdfFiles[0]);
    }
  };

  const removeFile = (fileToRemove: File) => {
    const updatedFiles = uploadedFiles.filter((file) => file !== fileToRemove);
    setUploadedFiles(updatedFiles);

    // If the removed file was the selected file, clear the selection
    if (selectedFile === fileToRemove) {
      setSelectedFile(updatedFiles.length > 0 ? updatedFiles[0] : null);
    }
  };

  return (
    <Card className="h-full flex flex-col">
      <CardContent className="flex flex-col h-full p-4 space-y-4">
        <div
          onClick={() => fileInputRef.current?.click()}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          className="border-2 border-dashed border-border rounded-md p-6 text-center cursor-pointer hover:border-primary transition-colors"
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            accept=".pdf"
            multiple
            className="hidden"
          />
          <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-2" />
          <p className="text-sm text-muted-foreground">
            Drag & drop PDF files here, or click to select files
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Max file size: 200MB
          </p>
        </div>

        <ScrollArea className="flex-grow">
          {uploadedFiles.length > 0 ? (
            <ul className="space-y-2">
              {uploadedFiles.map((file, index) => (
                <li
                  key={`${file.name}-${index}`}
                  className="flex items-center justify-between p-2 rounded-md bg-secondary"
                >
                  <div className="flex items-center flex-grow overflow-hidden">
                    <FileText className="h-5 w-5 mr-2 text-primary flex-shrink-0" />
                    <span className="text-sm truncate flex-grow">
                      {file.name}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedFile(file)}
                    >
                      View
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="hover:bg-destructive/10"
                      onClick={() => removeFile(file)}
                    >
                      <X className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-center text-muted-foreground">
              No files uploaded yet
            </p>
          )}
        </ScrollArea>

        {selectedFile && (
          <div className="flex-grow overflow-hidden">
            <object
              data={URL.createObjectURL(selectedFile)}
              type="application/pdf"
              width="100%"
              height="400px"
              className="border rounded-md"
            >
              <p>
                Your browser doesn&apos;t support PDF viewing.
                <a
                  href={URL.createObjectURL(selectedFile)}
                  download={selectedFile.name}
                >
                  Download the PDF
                </a>
              </p>
            </object>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default PDFViewerAndUpload;
