import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const languages = [
  { label: "Spanish", value: "Spanish" },
  { label: "French", value: "French" },
  { label: "German", value: "German" },
  { label: "Italian", value: "Italian" },
  { label: "Portuguese", value: "Portuguese" },
  { label: "Chinese (Simplified)", value: "Chinese (Simplified)" },
  { label: "Japanese", value: "Japanese" },
  { label: "Korean", value: "Korean" },
  { label: "Arabic", value: "Arabic" },
  { label: "Hindi", value: "Hindi" },
  { label: "Russian", value: "Russian" },
  { label: "Dutch", value: "Dutch" },
  { label: "Polish", value: "Polish" },
  { label: "Turkish", value: "Turkish" },
  { label: "Vietnamese", value: "Vietnamese" },
  { label: "Thai", value: "Thai" },
];

export default function LanguageSelector({
  value,
  setValue,
}: {
  value: string | null;
  setValue: React.Dispatch<React.SetStateAction<string | null>>;
}) {
  return (
    <Select value={value} onValueChange={setValue}>
      <SelectTrigger className="w-full max-w-48">
        <SelectValue placeholder="Select language" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectLabel>Target Language</SelectLabel>
          {languages.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}