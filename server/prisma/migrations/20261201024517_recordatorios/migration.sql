-- CreateEnum
CREATE TYPE "FrecuenciaRecordatorio" AS ENUM ('UNA_VEZ', 'SEMANAL', 'MENSUAL', 'ANUAL');

-- CreateTable
CREATE TABLE "Recordatorio" (
    "recordatorioId" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "mensaje" TEXT,
    "frecuencia" "FrecuenciaRecordatorio" NOT NULL,
    "proximaFecha" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Recordatorio_pkey" PRIMARY KEY ("recordatorioId")
);
