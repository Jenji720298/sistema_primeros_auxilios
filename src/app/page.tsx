import { CasoForm } from "@/components/CasoForm";

export default function Inicio() {
  return (
    <>
      <h1>Apoyo informativo en primeros auxilios escolares</h1>
      <p className="advertencia">
        Escenarios simulados con fines académicos. No emite diagnósticos médicos ni
        sustituye la atención de salud.
      </p>
      <CasoForm />
    </>
  );
}
