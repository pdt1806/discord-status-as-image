import { UseFormReturnType } from "@mantine/form";
import { DISIForm } from "./types";

export function limitTextarea(value: string) {
  return value
    .split("\n")
    .map((line) => line.slice(0, 48))
    .slice(0, 5)
    .join("\n");
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.addEventListener("load", (event) => {
      if (event.target && event.target.result) {
        const dataUrl = event.target.result.toString();
        return resolve(dataUrl);
      }
      reject(new Error("Failed to read the file."));
      return null;
    });

    reader.addEventListener("error", reject);

    reader.readAsDataURL(file);
  });
}

export function formatAndUpdateHex({
  value,
  propertyName,
  form,
}: {
  value: string;
  propertyName: string;
  form: UseFormReturnType<DISIForm, DISIForm, undefined>;
}) {
  const property = form.values[propertyName as keyof DISIForm];
  if (/^([A-Fa-f0-9]{1,6})?$/.test(value) && !property) {
    value = `#${value.toUpperCase()}`;
  }
  if (/^#([A-Fa-f0-9]{1,6})?$/.test(value) || value === "") {
    form.setValues({
      ...form.values,
      [propertyName]: value.toUpperCase(),
    });
  }
}

export const scrollToSection = (id: string) => {
  const section = document.getElementById(id);
  if (section) {
    section.scrollIntoView({ behavior: "smooth" });
  }
};
