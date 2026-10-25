import {
  ArrowRight,
  Award,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Headphones,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  UserRound,
  Users,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import constructionBg from "../assets/construction-bg.webp";
import aboutimgOne from "../assets/about-img-1.jpg";
import aboutimgTwo from "../assets/about-img-2.jpg";
import aboutimgThree from "../assets/about-img-3.jpg";
import { contactAPI } from "../services/api";

function Home() {
  const highlights = [
    {
      title: "4.8/5",
      label: "Project UI Rating",
      icon: Star,
    },
    {
      title: "Role Based",
      label: "Secure Access",
      icon: ShieldCheck,
    },
    {
      title: "Smart Project Control",
      label: "Centralized Management",
      icon: Trophy,
    },
    {
      title: "Smart Flow",
      label: "Management System",
      icon: Sparkles,
    },
  ];

  const stats = [
    {
      value: "150+",
      label: "Complete Projects",
    },
    {
      value: "10+",
      label: "Construction Groups",
    },
    {
      value: "200+",
      label: "Client Reviews",
    },
    {
      value: "30",
      label: "Winning Awards",
    },
  ];

  const awards = [
    {
      title: "Project Planning & Tracking",
      description:
        "Construction companies can organize project details, manage tasks, monitor progress, and keep project activities updated in one place.",
      icon: Building2,
    },
    {
      title: "Supplier & Material Control",
      description:
        "Hardware suppliers can handle material requests, quotations, orders, and delivery updates through a clear digital workflow.",
      icon: BadgeCheck,
    },
    {
      title: "Role-Based Dashboard Access",
      description:
        "Admins, construction companies, clients, and suppliers get separate dashboards with features designed for their responsibilities.",
      icon: ShieldCheck,
    },
  ];

  const teamMembers = [
    "Isuru Akash",
    "Saravanakumar Lakshanth",
    "Subramaniyam Nilusha",
    "Pasubathy Chithusshaa",
  ];

  const [contactForm, setContactForm] = useState({
    fullName: "",
    email: "",
    subject: "",
    message: "",
  });

  const [contactStatus, setContactStatus] = useState({
    type: "",
    text: "",
  });

  const [isSending, setIsSending] = useState(false);

  const updateContactField = (field, value) => {
    setContactForm((prev) => ({
      ...prev,
      [field]: value,
    }));

    setContactStatus({
      type: "",
      text: "",
    });
  };

  const handleContactSubmit = async (event) => {
    event.preventDefault();

    setIsSending(true);
    setContactStatus({
      type: "",
      text: "",
    });

    try {
      await contactAPI.sendMessage({
        ...contactForm,
        recipientRole: "admin",
        recipientUserId: null,
      });

      setContactStatus({
        type: "success",
        text: "Message sent successfully. Our team will contact you soon.",
      });

      setContactForm({
        fullName: "",
        email: "",
        subject: "",
        message: "",
      });
    } catch (error) {
      setContactStatus({
        type: "error",
        text: error.message || "Failed to send message. Please try again.",
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <main className="bg-[#0B0F14] text-white">
      {/* Hero Section */}
      <section
        id="home"
        className="relative flex min-h-screen items-center overflow-hidden px-4 pb-12 pt-24 sm:px-6 sm:pb-16 sm:pt-28"
      >
        <div className="absolute inset-0">
          <img
            src={constructionBg}
            alt="Construction site"
            className="h-full w-full scale-105 object-cover blur-[4px]"
          />
          <div className="absolute inset-0 bg-[#070A0F]/75" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(245,158,11,0.25),transparent_35%),linear-gradient(to_bottom,rgba(7,10,15,0.55),rgba(7,10,15,0.95))]" />
        </div>

        <div className="relative z-10 mx-auto max-w-6xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-xs font-bold text-amber-400 sm:mb-6 sm:px-5 sm:text-sm"
          >
            <Building2 size={18} />
            Construction Management System
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className="mx-auto mb-5 max-w-5xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl md:mb-6 md:text-6xl lg:text-7xl"
          >
            Build smarter with{" "}
            <span className="text-amber-500">SiteVision</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="mx-auto mb-8 max-w-3xl text-base leading-7 text-slate-300 sm:text-lg sm:leading-8 md:mb-10 md:text-xl"
          >
            SiteVision helps construction teams organize projects, connect
            clients, manage hardware suppliers, track progress, and keep every
            important workflow in one modern digital platform.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="flex items-center justify-center"
          >
            <Link
              to="/signup"
              className="group flex w-full max-w-xs items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3.5 font-extrabold text-black transition hover:bg-amber-400 sm:w-auto sm:max-w-none sm:px-7 sm:py-4"
            >
              Get Started
              <ArrowRight
                size={19}
                className="transition group-hover:translate-x-1"
              />
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.45 }}
            className="mt-10 grid grid-cols-1 gap-4 sm:mt-12 sm:grid-cols-2 sm:gap-5 lg:mt-16 lg:grid-cols-4"
          >
            {highlights.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-700/70 bg-slate-950/45 p-5 text-left shadow-xl shadow-black/20 backdrop-blur-md transition hover:-translate-y-1 hover:border-amber-500/60 sm:p-6"
                >
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400">
                    <Icon size={24} />
                  </div>

                  <h3 className="text-2xl font-extrabold text-white">
                    {item.title}
                  </h3>

                  <p className="mt-1 text-sm font-semibold text-amber-400">
                    {item.label}
                  </p>
                </div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="relative overflow-hidden px-4 py-16 sm:px-6 sm:py-20 lg:py-24">
        <div className="absolute left-0 top-20 h-96 w-96 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-blue-500/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl">
          <div className="grid grid-cols-1 items-center gap-8 sm:gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
            >
              <p className="mb-4 text-sm font-semibold text-slate-400">
                <a href="#home" className="hover:text-amber-400">
                  Home
                </a>{" "}
                / <span className="text-amber-400">About</span>
              </p>

              <h2 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl md:text-5xl lg:text-6xl">
                Crafting Excellence{" "}
                <span className="text-amber-500">Together</span>
              </h2>

              <p className="mt-5 max-w-2xl text-base leading-7 text-slate-300 sm:mt-6 sm:text-lg sm:leading-8">
                At SiteVision, we believe in the power of collaboration to
                achieve extraordinary results. With a clear digital workflow,
                role-based access, and modern construction management tools, our
                system helps teams plan better, communicate faster, and manage
                construction work with confidence.
              </p>

              <div className="mt-8 flex flex-col gap-4 sm:flex-row">
                <Link
                  to="/signup"
                  className="group flex w-fit items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 font-extrabold text-black transition hover:bg-amber-400"
                >
                  Start Now
                  <ArrowRight
                    size={18}
                    className="transition group-hover:translate-x-1"
                  />
                </Link>

                <a
                  href="#contact"
                  className="flex w-fit items-center gap-2 rounded-xl border border-slate-700 px-6 py-3 font-bold text-slate-200 transition hover:border-amber-500 hover:text-amber-400"
                >
                  Contact Team
                </a>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
              className="relative"
            >
              <div className="absolute -left-8 -top-8 h-40 w-40 rounded-full bg-amber-500/20 blur-3xl" />
              <div className="absolute -bottom-8 -right-8 h-48 w-48 rounded-full bg-blue-500/20 blur-3xl" />

              <div className="relative overflow-hidden rounded-[2rem] border border-slate-800 bg-slate-900/70 p-3 shadow-2xl shadow-black/30">
                <img
                  src={aboutimgTwo}
                  alt="Construction professionals"
                  className="h-[260px] w-full rounded-[1.5rem] object-cover sm:h-[320px] lg:h-[380px]"
                />

                <div className="absolute bottom-5 left-5 right-5 rounded-2xl border border-white/10 bg-black/55 p-4 backdrop-blur-xl sm:bottom-7 sm:left-7 sm:right-7 sm:p-5">
                  <p className="text-sm font-bold text-amber-400">
                    SiteVision System
                  </p>
                  <p className="mt-2 text-lg font-extrabold text-white">
                    Built for construction teams, clients, and hardware
                    suppliers.
                  </p>
                </div>
              </div>
            </motion.div>
          </div>

          <div className="mx-auto mt-14 max-w-5xl text-center sm:mt-16 lg:mt-20">
            <p className="text-base font-semibold leading-7 text-slate-200 sm:text-lg sm:leading-8 md:text-2xl md:leading-9">
              SiteVision is committed to revolutionizing the construction
              industry with innovative, sustainable, and cost-effective digital
              solutions. With a smart role-based system, our platform helps
              improve project visibility, reduce communication gaps, and support
              better decision-making from start to finish.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 sm:mt-14 sm:gap-5 md:grid-cols-4">
            {stats.map((item) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5 }}
                className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5 text-center backdrop-blur transition hover:-translate-y-1 hover:border-amber-500/60 sm:p-6"
              >
                <p className="text-4xl font-extrabold text-amber-400">
                  {item.value}
                </p>
                <p className="mt-2 text-sm font-medium text-slate-400">
                  {item.label}
                </p>
              </motion.div>
            ))}
          </div>

          {/* Mission */}
          <div className="mt-14 grid grid-cols-1 items-center gap-8 sm:mt-16 sm:gap-10 lg:mt-20 lg:grid-cols-2 lg:gap-12">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
              className="relative"
            >
              <div className="absolute -left-6 -top-6 h-36 w-36 rounded-full bg-amber-500/20 blur-3xl" />

              <div className="relative grid grid-cols-2 gap-3 sm:gap-4">
                <img
                  src={aboutimgThree}
                  alt="Construction blueprint"
                  className="h-48 w-full rounded-[1.5rem] border border-slate-800 object-cover shadow-2xl shadow-black/30 sm:h-60 sm:rounded-[2rem] lg:h-72"
                />
                <img
                  src={aboutimgOne}
                  alt="Construction planning"
                  className="mt-8 h-48 w-full rounded-[1.5rem] border border-slate-800 object-cover shadow-2xl shadow-black/30 sm:mt-12 sm:h-60 sm:rounded-[2rem] lg:h-72"
                />
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
            >
              <p className="mb-4 text-sm font-bold uppercase tracking-[0.3em] text-amber-400">
                Our Mission
              </p>

              <h3 className="text-3xl font-extrabold leading-tight text-white sm:text-4xl">
                Building a smarter digital workflow
              </h3>

              <p className="mt-5 text-base leading-7 text-slate-300 sm:mt-6 sm:text-lg sm:leading-8">
                To provide reliable, secure, and user-friendly construction
                management solutions that help organizations efficiently manage
                projects, resources, budgets, and workforce while improving
                collaboration and operational excellence.
              </p>

              <div className="mt-7 space-y-4">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="text-amber-400" size={22} />
                  <p className="font-semibold text-slate-200">
                    Supporting smart construction project management
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <CheckCircle2 className="text-amber-400" size={22} />
                  <p className="font-semibold text-slate-200">
                    Creating a smooth connection between all project roles
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <CheckCircle2 className="text-amber-400" size={22} />
                  <p className="font-semibold text-slate-200">
                    Reducing manual work through a centralized system
                  </p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Vision */}
          <div className="mt-14 grid grid-cols-1 items-center gap-8 sm:mt-16 sm:gap-10 lg:mt-20 lg:grid-cols-2 lg:gap-12">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
              className="order-2 lg:order-1"
            >
              <p className="mb-4 text-sm font-bold uppercase tracking-[0.3em] text-amber-400">
                Our Vision
              </p>

              <h3 className="text-3xl font-extrabold leading-tight text-white sm:text-4xl">
                A connected future for construction
              </h3>

              <p className="mt-5 text-base leading-7 text-slate-300 sm:mt-6 sm:text-lg sm:leading-8">
                To transform construction site management through innovative
                digital solutions that improve efficiency, transparency, and
                sustainable project success.
              </p>

              <div className="mt-7 space-y-4">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="text-amber-400" size={22} />
                  <p className="font-semibold text-slate-200">
                    Improve modern construction communication
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <CheckCircle2 className="text-amber-400" size={22} />
                  <p className="font-semibold text-slate-200">
                    Encourage organized and sustainable project handling
                  </p>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
              className="relative order-1 lg:order-2"
            >
              <div className="absolute -right-6 -top-6 h-40 w-40 rounded-full bg-blue-500/20 blur-3xl" />

              <div className="relative overflow-hidden rounded-[2rem] border border-slate-800 bg-slate-900/70 p-3 shadow-2xl shadow-black/30">
                <img
                  src={aboutimgTwo}
                  alt="Construction site team"
                  className="h-[260px] w-full rounded-[1.5rem] object-cover sm:h-[320px] lg:h-[360px]"
                />

                <div className="absolute right-5 top-5 rounded-2xl border border-white/10 bg-black/55 px-4 py-3 backdrop-blur-xl sm:right-7 sm:top-7 sm:px-5 sm:py-4">
                  <p className="text-3xl font-extrabold text-amber-400">24/7</p>
                  <p className="text-sm text-slate-300">System Access</p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Awards / Highlights */}
          <div className="mt-14 grid grid-cols-1 gap-5 sm:mt-16 sm:grid-cols-2 lg:mt-20 lg:grid-cols-3 lg:gap-6">
            {awards.map((item) => {
              const Icon = item.icon;

              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 28 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6 }}
                  className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6 shadow-xl shadow-black/20 backdrop-blur transition hover:-translate-y-1 hover:border-amber-500/60 sm:p-8"
                >
                  <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-400">
                    <Icon size={28} />
                  </div>

                  <h3 className="text-2xl font-extrabold">{item.title}</h3>

                  <p className="mt-4 leading-7 text-slate-400">
                    {item.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="relative px-4 py-16 sm:px-6 sm:py-20 lg:py-24">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(245,158,11,0.08),transparent_35%)]" />

        <div className="relative mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <p className="mb-4 text-sm font-bold uppercase tracking-[0.3em] text-amber-400">
              Contact Us
            </p>

            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl md:text-5xl">
              Meet the SiteVision team
            </h2>

            <p className="mx-auto mt-4 max-w-3xl text-base leading-7 text-slate-400 sm:mt-5 sm:text-lg sm:leading-8">
              Our team is focused on building a practical, modern, and
              user-friendly construction management system for the final
              computing project.
            </p>
          </div>

          <div className="mb-10 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:mb-14 lg:grid-cols-4">
            {teamMembers.map((member) => (
              <motion.div
                key={member}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5 }}
                className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5 text-center shadow-xl shadow-black/20 backdrop-blur transition hover:-translate-y-1 hover:border-amber-500/60 sm:p-6"
              >
                <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-amber-500/10 text-amber-400">
                  <UserRound size={38} />
                </div>

                <h3 className="text-lg font-extrabold text-white">{member}</h3>

                <p className="mt-2 text-sm text-slate-400">
                  SiteVision Project Team
                </p>
              </motion.div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-5 sm:gap-8 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5 backdrop-blur sm:p-8">
              <h3 className="text-2xl font-extrabold">Get in touch</h3>

              <p className="mt-4 leading-7 text-slate-400">
                Have a question about SiteVision, project features, or system
                workflow? Send us a message and our team will get back to you.
              </p>

              <div className="mt-8 space-y-5">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400">
                    <Mail size={22} />
                  </div>
                  <div>
                    <p className="font-bold">Email</p>
                    <p className="text-sm text-slate-400">
                      sitevision.project@gmail.com
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400">
                    <Phone size={22} />
                  </div>
                  <div>
                    <p className="font-bold">Phone</p>
                    <p className="text-sm text-slate-400">+94 77 000 0000</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400">
                    <MapPin size={22} />
                  </div>
                  <div>
                    <p className="font-bold">Location</p>
                    <p className="text-sm text-slate-400">Sri Lanka</p>
                  </div>
                </div>
              </div>
            </div>

            <form
              onSubmit={handleContactSubmit}
              className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5 backdrop-blur sm:p-8"
            >
              {contactStatus.text && (
                <div
                  className={`mb-5 rounded-xl border px-4 py-3 text-sm font-semibold ${
                    contactStatus.type === "success"
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                      : "border-red-500/30 bg-red-500/10 text-red-300"
                  }`}
                >
                  {contactStatus.text}
                </div>
              )}

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-300">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={contactForm.fullName}
                    onChange={(event) =>
                      updateContactField("fullName", event.target.value)
                    }
                    placeholder="Enter your name"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-amber-500"
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-300">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={contactForm.email}
                    onChange={(event) =>
                      updateContactField("email", event.target.value)
                    }
                    placeholder="Enter your email"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-amber-500"
                    required
                  />
                </div>
              </div>

              <div className="mt-5">
                <label className="mb-2 block text-sm font-semibold text-slate-300">
                  Subject
                </label>
                <input
                  type="text"
                  value={contactForm.subject}
                  onChange={(event) =>
                    updateContactField("subject", event.target.value)
                  }
                  placeholder="Enter message subject"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-amber-500"
                  required
                />
              </div>

              <div className="mt-5">
                <label className="mb-2 block text-sm font-semibold text-slate-300">
                  Message
                </label>
                <textarea
                  rows="5"
                  value={contactForm.message}
                  onChange={(event) =>
                    updateContactField("message", event.target.value)
                  }
                  placeholder="Write your message"
                  className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-amber-500"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isSending}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 font-extrabold text-black transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSending ? "Sending..." : "Send Message"}
                <Headphones size={18} />
              </button>
            </form>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Home;
