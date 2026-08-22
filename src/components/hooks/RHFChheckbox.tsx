// components/CommonCheckbox.tsx
"use client"
import { Checkbox } from "@/components/ui/checkbox";

interface CommonCheckboxProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export default function CommonCheckbox({ label, checked, onChange }: CommonCheckboxProps) {
  return (
    <div className="flex items-center gap-2">
      <Checkbox checked={checked} className="cursor-pointer" onCheckedChange={onChange} />
      <label>{label}</label>
    </div>
  );
}
