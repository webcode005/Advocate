import { useEffect, useState } from 'react';
import { ChamberPortalModal } from './components/ChamberPortalModal';
import { ChambersAndProofSection } from './components/ChambersAndProofSection';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { HubTab, IntakeAndScheduleHub } from './components/IntakeAndScheduleHub';
import { Navbar } from './components/Navbar';
import { PracticeAreasSection } from './components/PracticeAreasSection';
import { SecurityStandardsSection } from './components/SecurityStandardsSection';
import {
  loadAppointments,
  loadIntakes,
  saveAppointments,
  saveIntakes,
} from './lib/vault';
import {
  AppointmentStatus,
  ClientIntakeRecord,
  ConsultationAppointment,
  IntakeStatus,
  MatterCategory,
} from './types/legal';

export default function App() {
  const [hubTab, setHubTab] = useState<HubTab>('intake');
  const [selectedCategory, setSelectedCategory] = useState<MatterCategory>(
    MatterCategory.CRIMINAL
  );
  const [intakes, setIntakes] = useState<ClientIntakeRecord[]>([]);
  const [appointments, setAppointments] = useState<ConsultationAppointment[]>([]);
  const [linkedIntake, setLinkedIntake] = useState<ClientIntakeRecord | null>(null);
  const [portalOpen, setPortalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const [loadedIntakes, loadedAppointments] = await Promise.all([
        loadIntakes(),
        loadAppointments(),
      ]);
      if (active) {
        setIntakes(loadedIntakes);
        setAppointments(loadedAppointments);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleOpenBookConsultation = () => {
    setHubTab('schedule');
    scrollToSection('intake-hub');
  };

  const handleStartIntake = () => {
    setHubTab('intake');
    scrollToSection('intake-hub');
  };

  const handleSelectMatterForIntake = (category: MatterCategory) => {
    setSelectedCategory(category);
    setHubTab('intake');
    scrollToSection('intake-hub');
  };

  const handleIntakeSubmitted = async (record: ClientIntakeRecord) => {
    const updated = [record, ...intakes];
    setIntakes(updated);
    await saveIntakes(updated);
  };

  const handleProceedToSchedule = (record: ClientIntakeRecord) => {
    setLinkedIntake(record);
    setSelectedCategory(record.category);
    setHubTab('schedule');
    scrollToSection('intake-hub');
  };

  const handleAppointmentBooked = async (appointment: ConsultationAppointment) => {
    const updated = [appointment, ...appointments];
    setAppointments(updated);
    await saveAppointments(updated);
  };

  const handleUpdateIntakeStatus = async (id: string, status: IntakeStatus) => {
    const updated = intakes.map((item) => (item.id === id ? { ...item, status } : item));
    setIntakes(updated);
    await saveIntakes(updated);
  };

  const handleDeleteIntake = async (id: string) => {
    const updated = intakes.filter((item) => item.id !== id);
    setIntakes(updated);
    await saveIntakes(updated);
  };

  const handleUpdateAppointmentStatus = async (id: string, status: AppointmentStatus) => {
    const updated = appointments.map((apt) => (apt.id === id ? { ...apt, status } : apt));
    setAppointments(updated);
    await saveAppointments(updated);
  };

  const handleDeleteAppointment = async (id: string) => {
    const updated = appointments.filter((apt) => apt.id !== id);
    setAppointments(updated);
    await saveAppointments(updated);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F4] text-[#12151C]">
      <Navbar
        onNavigateSection={scrollToSection}
        onOpenBookConsultation={handleOpenBookConsultation}
        onOpenChamberPortal={() => setPortalOpen(true)}
      />

      <main className="flex-1">
        <HeroSection
          onBookConsultation={handleOpenBookConsultation}
          onStartIntake={handleStartIntake}
        />

        <PracticeAreasSection onSelectMatterForIntake={handleSelectMatterForIntake} />

        <ChambersAndProofSection />

        <IntakeAndScheduleHub
          activeTab={hubTab}
          onChangeTab={setHubTab}
          preselectedCategory={selectedCategory}
          intakes={intakes}
          appointments={appointments}
          linkedIntakeForSchedule={linkedIntake}
          onIntakeSubmitted={handleIntakeSubmitted}
          onProceedToSchedule={handleProceedToSchedule}
          onAppointmentBooked={handleAppointmentBooked}
        />

        <SecurityStandardsSection />
      </main>

      <Footer
        onNavigateSection={scrollToSection}
        onOpenChamberPortal={() => setPortalOpen(true)}
      />

      <ChamberPortalModal
        isOpen={portalOpen}
        onClose={() => setPortalOpen(false)}
        intakes={intakes}
        appointments={appointments}
        onUpdateIntakeStatus={handleUpdateIntakeStatus}
        onDeleteIntake={handleDeleteIntake}
        onUpdateAppointmentStatus={handleUpdateAppointmentStatus}
        onDeleteAppointment={handleDeleteAppointment}
      />
    </div>
  );
}
