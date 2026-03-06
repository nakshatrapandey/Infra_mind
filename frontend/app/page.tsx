'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Camera, Image as ImageIcon, Send, Loader2, CheckCircle, MapPin, Clock, ShieldCheck } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import Link from 'next/link';

export default function Home() {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let id = localStorage.getItem('infraMindSessionId');
    if (!id) {
      id = uuidv4();
      localStorage.setItem('infraMindSessionId', id);
    }
    setSessionId(id);
  }, []);

  const handleImageCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const getBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileInputRef.current?.files?.[0]) return;

    setIsSubmitting(true);

    try {
      const file = fileInputRef.current.files[0];
      const base64Image = await getBase64(file);
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

      const response = await fetch(`${apiUrl}/api/complaints/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, image: base64Image, description }),
      });

      if (!response.ok) throw new Error('Failed to submit complaint');
      setIsSuccess(true);
    } catch (error) {
      console.error("Submission error:", error);
      alert("Note: Backend API is not connected yet (Person 2's job)! Network Error assumed.");
      // Fallback for hackathon demo purposes if backend isn't up
      setTimeout(() => setIsSuccess(true), 1500);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-6 relative overflow-hidden">
        <div className="relative z-10 bg-white/70 backdrop-blur-xl p-10 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-white/50 max-w-md w-full text-center flex flex-col items-center transform transition-all duration-500 animate-in fade-in zoom-in-95">
          <div className="w-24 h-24 bg-green-50 rounded-full flex items-center justify-center mb-6 shadow-inner">
            <CheckCircle className="w-12 h-12 text-green-500" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-[#0F172A] mb-3">Report Submitted</h1>
          <p className="text-[#334155] mb-8 leading-relaxed">
            Our AI has processed your image and routed it to the correct facility team automatically.
          </p>

          <div className="w-full bg-blue-50/50 backdrop-blur border border-blue-100/50 p-5 rounded-2xl mb-8 text-sm text-[#0369A1] text-left">
            <span className="font-semibold block mb-1 text-[#0F172A]">Track Your Issue</span>
            Create an account to track the resolution progress and get notified when it's fixed.
          </div>

          <Link
            href="/signup"
            className="w-full bg-gradient-to-r from-[#0369A1] to-[#0ea5e9] hover:from-[#025b8c] hover:to-[#0284c7] text-white font-semibold py-3.5 px-4 rounded-xl transition-all duration-300 shadow-[0_4px_12px_rgba(3,105,161,0.25)] hover:shadow-[0_6px_20px_rgba(3,105,161,0.4)] flex justify-center items-center"
          >
            Create Account
          </Link>
          <button
            onClick={() => {
              setIsSuccess(false);
              setImagePreview(null);
              setDescription('');
            }}
            className="w-full mt-5 text-[#334155] hover:text-[#0F172A] font-medium py-2 transition-colors duration-200"
          >
            Report Another Issue
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-start pt-32 pb-16 px-4 sm:px-6 relative overflow-hidden">

      {/* Hero Section */}
      <div className="w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-8 items-center z-10">

        <div className="text-center lg:text-left pt-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-100 text-sm font-medium text-[#0369A1] mb-6 shadow-sm">
            <ShieldCheck className="w-4 h-4" />
            AI-Powered Infrastructure Management
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#0F172A] mb-6 leading-[1.15]">
            See an issue? <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0369A1] to-[#0ea5e9]">
              Snap, send, solved.
            </span>
          </h1>
          <p className="text-lg text-[#334155] mb-8 max-w-lg mx-auto lg:mx-0 leading-relaxed">
            Don't let broken facilities ruin campus life. Take a quick photo, describe the problem, and our AI will route it to the exact maintenance team anonymously.
          </p>

          <div className="hidden lg:flex items-center gap-6 mt-10">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2 font-bold text-[#0F172A]"><MapPin className="w-5 h-5 text-[#0369A1]" /> Auto-Routing</div>
              <span className="text-sm text-[#334155]">AI assigns the right team</span>
            </div>
            <div className="w-px h-10 bg-gray-200"></div>
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2 font-bold text-[#0F172A]"><Clock className="w-5 h-5 text-[#0369A1]" /> Under 30s</div>
              <span className="text-sm text-[#334155]">Fastest way to report</span>
            </div>
          </div>
        </div>

        {/* Glassmorphic Form Card */}
        <div className="w-full max-w-md mx-auto relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-[#0369A1]/30 to-[#0ea5e9]/30 rounded-[2rem] blur-xl opacity-50 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>

          <div className="relative bg-white/70 backdrop-blur-xl p-6 sm:p-8 rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-white/60 flex flex-col items-center w-full">
            <div className="w-full text-center mb-6">
              <h2 className="text-2xl font-bold text-[#0F172A]">Report Issue</h2>
              <p className="text-sm text-[#334155] mt-1">Submit anonymously, zero signup required.</p>
            </div>

            <form onSubmit={handleSubmit} className="w-full space-y-5">

              <div className="w-full bg-white/80 rounded-2xl p-2 shadow-sm border border-gray-100/80 overflow-hidden relative transition-all duration-300 hover:shadow-md">
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  ref={fileInputRef}
                  onChange={handleImageCapture}
                  className="hidden"
                  required
                />

                {imagePreview ? (
                  <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden bg-gray-100/50">
                    <img src={imagePreview} alt="Captured issue" className="object-cover w-full h-full" />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute bottom-4 right-4 bg-white/20 backdrop-blur-md border border-white/30 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-white/30 transition-all flex items-center gap-2 shadow-lg"
                    >
                      <Camera className="w-4 h-4" /> Retake
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full aspect-[4/3] flex flex-col items-center justify-center bg-gray-50/50 hover:bg-[#F8FAFC] transition-colors border-2 border-dashed border-gray-200 hover:border-[#0369A1]/40 rounded-xl cursor-pointer"
                  >
                    <div className="bg-white p-4 rounded-full shadow-sm mb-4 border border-gray-100">
                      <Camera className="w-8 h-8 text-[#0369A1]" />
                    </div>
                    <span className="font-semibold text-[#0F172A]">Take a Photo</span>
                    <span className="text-sm text-[#334155] mt-1">Or select from gallery</span>
                  </button>
                )}
              </div>

              <div className="bg-white/80 rounded-2xl shadow-sm border border-gray-100/80 overflow-hidden transition-all duration-300 hover:shadow-md focus-within:ring-2 focus-within:ring-[#0369A1]/20 focus-within:border-[#0369A1]/30">
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Additional details (optional)&#10;e.g., 'Water is leaking from the 2nd floor ceiling.'"
                  className="w-full min-h-[110px] p-4 resize-none focus:outline-none focus:ring-0 border-0 text-[#0F172A] placeholder:text-gray-400 bg-transparent"
                />
              </div>

              <button
                type="submit"
                disabled={!imagePreview || isSubmitting}
                className="w-full relative group/btn overflow-hidden disabled:opacity-70 disabled:cursor-not-allowed bg-gradient-to-r from-[#0369A1] to-[#0ea5e9] text-white font-semibold py-4 px-6 rounded-xl transition-all duration-300 shadow-[0_4px_12px_rgba(3,105,161,0.25)] hover:shadow-[0_6px_20px_rgba(3,105,161,0.4)] flex items-center justify-center gap-2"
              >
                {/* Button shine effect */}
                <div className="absolute inset-0 -translate-x-[100%] group-hover/btn:animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />

                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Analyzing Issue...
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    Submit Ticket
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

      </div>
    </main>
  );
}
