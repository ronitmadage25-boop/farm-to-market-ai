import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { apiRequest } from "../../../lib/api";
import { insertCropSchema } from "@shared/schema";
import { Loader2, UploadCloud, CheckCircle2, Sparkles, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../components/ui/card";
import { Label } from "../../../components/ui/label";
import { Input } from "../../../components/ui/input";
import { Button } from "../../../components/ui/button";

// Extend the shared schema if necessary, or use it directly
const formSchema = insertCropSchema.extend({
  imageObject: z.any().optional(), // For the file input
});

type FormData = z.infer<typeof formSchema>;

export default function FarmerUpload() {
  const [, setLocation] = useLocation();
  const [isUploading, setIsUploading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      description: "",
      location: "",
      quantity: 0,
      price: 0,
    },
  });

  const watchName = useWatch({ control, name: "name" });
  const watchLocation = useWatch({ control, name: "location" });
  
  const [aiSuggestion, setAiSuggestion] = useState<any>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);

  useEffect(() => {
    const fetchSuggestion = async () => {
      if (watchName && watchName.length > 2 && watchLocation && watchLocation.length > 2) {
        setIsAiLoading(true);
        try {
          const res = await apiRequest("POST", "/api/ai/price-suggestion", { cropName: watchName, location: watchLocation });
          const data = await res.json();
          setAiSuggestion(data);
        } catch (e) {
          console.error(e);
        } finally {
          setIsAiLoading(false);
        }
      } else {
        setAiSuggestion(null);
      }
    };

    const delay = setTimeout(fetchSuggestion, 800);
    return () => clearTimeout(delay);
  }, [watchName, watchLocation]);

  const uploadToCloudinary = async (file: File): Promise<string | null> => {
    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

    if (!cloudName || !uploadPreset) {
      console.warn("Cloudinary env vars missing. Skipping image upload.");
      return null;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", uploadPreset);

    try {
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        {
          method: "POST",
          body: formData,
        }
      );
      if (!response.ok) throw new Error("Cloudinary upload failed");
      const data = await response.json();
      return data.secure_url; // the hosted image URL
    } catch (err) {
      console.error(err);
      return null;
    }
  };

  const onSubmit = async (data: FormData) => {
    setIsUploading(true);
    setServerError("");

    try {
      let imageUrl = null;

      // Handle image upload if a file was selected
      const fileInput = data.imageObject as FileList;
      if (fileInput && fileInput.length > 0) {
        imageUrl = await uploadToCloudinary(fileInput[0]);
      }

      // POST to backend
      const payload = {
        name: data.name,
        description: data.description,
        location: data.location,
        quantity: typeof data.quantity === "string" ? parseFloat(data.quantity) : data.quantity,
        price: typeof data.price === "string" ? parseFloat(data.price) : data.price,
        image: imageUrl,
      };

      const res = await apiRequest("POST", "/api/crops", payload);
      await res.json();
      
      setSuccess(true);
      setTimeout(() => setLocation("/farmer/listings"), 2000);
    } catch (err: any) {
      setServerError(err.message || "An error occurred while uploading.");
    } finally {
      setIsUploading(false);
    }
  };

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center h-full">
        <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4">
          <CheckCircle2 size={32} />
        </div>
        <h2 className="text-2xl font-bold text-slate-800">Crop Uploaded Successfully!</h2>
        <p className="text-slate-500 mt-2">Your crop is now Pending Admin Approval.</p>
        <p className="text-sm text-slate-400 mt-4">Redirecting to your listings...</p>
      </div>
    );
  }

  return (
    <Card className="max-w-2xl mx-auto shadow-sm border-slate-200">
      <CardHeader>
        <CardTitle>List a New Crop</CardTitle>
        <CardDescription>
          Fill in the details below. All uploads are reviewed by the administration before appearing on the public marketplace.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="name">Crop Name <span className="text-red-500">*</span></Label>
            <Input id="name" placeholder="e.g. Organic Basmati Rice" {...register("name")} />
            {errors.name && <p className="text-red-500 text-sm">{errors.name.message as string}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description <span className="text-red-500">*</span></Label>
            <textarea
              id="description"
              rows={4}
              className="flex w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500"
              placeholder="Describe your crop's quality, harvest date, and any special farming methods used."
              {...register("description")}
            />
            {errors.description && <p className="text-red-500 text-sm">{errors.description.message as string}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="quantity">Quantity Available (kg) <span className="text-red-500">*</span></Label>
              <Input
                id="quantity"
                type="number"
                step="0.01"
                min="0"
                placeholder="100"
                {...register("quantity", { valueAsNumber: true })}
              />
              {errors.quantity && <p className="text-red-500 text-sm">{errors.quantity.message as string}</p>}
            </div>
            <div className="space-y-2 relative">
              <Label htmlFor="price">Price per kg (₹) <span className="text-red-500">*</span></Label>
              <Input
                id="price"
                type="number"
                step="0.01"
                min="0"
                placeholder="50"
                {...register("price", { valueAsNumber: true })}
              />
              {errors.price && <p className="text-red-500 text-sm">{errors.price.message as string}</p>}

              <AnimatePresence>
                {aiSuggestion && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0, y: -10 }} 
                    animate={{ opacity: 1, height: "auto", y: 0 }} 
                    exit={{ opacity: 0, height: 0, y: -10 }} 
                    className="mt-3 overflow-hidden"
                  >
                    <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-xl p-4 shadow-sm">
                      <div className="flex items-center gap-2 text-emerald-700 font-bold mb-3">
                        <Sparkles size={16} className="animate-pulse" />
                        AI Market Insights
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-center text-sm">
                        <div className="bg-white p-2 rounded-lg border border-emerald-100 flex flex-col justify-center shadow-xs">
                          <p className="text-[10px] uppercase font-bold text-slate-400">Suggested</p>
                          <p className="font-bold text-emerald-700 text-lg">₹{aiSuggestion.suggestedPrice}</p>
                        </div>
                        <div className="bg-white p-2 rounded-lg border border-emerald-100 flex flex-col justify-center items-center shadow-xs">
                          <p className="text-[10px] uppercase font-bold text-slate-400">Demand</p>
                          <p className="font-bold text-slate-700 flex items-center gap-1 mt-0.5">
                            {aiSuggestion.demandLevel === 'High' && <TrendingUp size={14} className="text-emerald-500"/>}
                            {aiSuggestion.demandLevel === 'Medium' && <Minus size={14} className="text-amber-500"/>}
                            {aiSuggestion.demandLevel === 'Low' && <TrendingDown size={14} className="text-red-500"/>}
                            {aiSuggestion.demandLevel}
                          </p>
                        </div>
                        <div className="bg-white p-2 rounded-lg border border-emerald-100 flex flex-col justify-center shadow-xs">
                           <p className="text-[10px] uppercase font-bold text-slate-400">Est. Profit</p>
                           <p className="font-bold text-slate-700 mt-0.5">~{aiSuggestion.profitMargin}%</p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
                {isAiLoading && !aiSuggestion && (
                  <motion.div initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0}} className="text-xs text-slate-400 mt-2 flex items-center gap-2">
                    <Loader2 size={12} className="animate-spin" /> Analyzing market forces...
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="location">Farm Location / Region</Label>
            <Input id="location" placeholder="e.g. Nashik, Maharashtra" {...register("location")} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="image">Crop Image (Cloudinary)</Label>
            <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center hover:bg-slate-50 transition-colors">
              <UploadCloud className="mx-auto h-12 w-12 text-slate-400 mb-4" />
              <input
                id="image"
                type="file"
                accept="image/*"
                className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-green-50 file:text-green-700 hover:file:bg-green-100"
                {...register("imageObject")}
              />
              <p className="text-xs text-slate-500 mt-2">JPG, PNG, WebP up to 5MB</p>
            </div>
          </div>

          {serverError && (
            <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm">
              {serverError}
            </div>
          )}

          <Button type="submit" disabled={isUploading} className="w-full bg-green-600 hover:bg-green-700">
            {isUploading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Uploading wait...
              </>
            ) : (
              "Submit Crop Listing"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
