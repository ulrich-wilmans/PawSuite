import { Modal } from '../../components/ui';
import { CompanyForm } from './CompanyForm';
import { useUIStore } from '../../store';

export function CompanyModal() {
  const open = useUIStore((s) => s.companyModalOpen);
  const setOpen = useUIStore((s) => s.setCompanyModalOpen);
  return (
    <Modal open={open} onClose={() => setOpen(false)} title="Company Settings" wide>
      <CompanyForm onSaved={() => setOpen(false)} />
    </Modal>
  );
}
