-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "LeadType" AS ENUM ('RESIDENTIAL', 'BUILDER');

-- CreateEnum
CREATE TYPE "LeadStatus" AS ENUM ('NEW', 'CALLED', 'QUOTED', 'WON', 'COMPLETED', 'LOST');

-- CreateEnum
CREATE TYPE "ServiceType" AS ENUM ('DRYWALL_REPAIR', 'HANG_FINISH', 'TEXTURE_MATCHING', 'REMODEL_BASEMENT', 'NEW_CONSTRUCTION', 'WATER_DAMAGE_RESTORATION', 'OTHER');

-- CreateEnum
CREATE TYPE "Timeline" AS ENUM ('ASAP', 'WITHIN_2_WEEKS', 'WITHIN_A_MONTH', 'FLEXIBLE');

-- CreateEnum
CREATE TYPE "FileKind" AS ENUM ('PHOTO', 'PLAN');

-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELED');

-- CreateEnum
CREATE TYPE "ApplicantRole" AS ENUM ('LABORER', 'HANGER', 'FINISHER', 'CREW_LEAD');

-- CreateEnum
CREATE TYPE "ApplicantStatus" AS ENUM ('NEW', 'CONTACTED', 'HIRED', 'PASSED');

-- CreateEnum
CREATE TYPE "PriceCategory" AS ENUM ('REPAIR_TIER', 'SQFT_RATE', 'FINISH_LEVEL', 'TEXTURE_ADDON', 'SETTING');

-- CreateTable
CREATE TABLE "Lead" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "type" "LeadType" NOT NULL DEFAULT 'RESIDENTIAL',
    "status" "LeadStatus" NOT NULL DEFAULT 'NEW',
    "service" "ServiceType" NOT NULL,
    "timeline" "Timeline",
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "address" TEXT,
    "city" TEXT NOT NULL,
    "notes" TEXT,
    "companyName" TEXT,
    "projectName" TEXT,
    "smsConsent" BOOLEAN NOT NULL DEFAULT false,
    "calledAt" TIMESTAMP(3),
    "quotedAt" TIMESTAMP(3),
    "wonAt" TIMESTAMP(3),
    "lostAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "lostReason" TEXT,
    "quoteAmount" DECIMAL(10,2),
    "depositAmount" DECIMAL(10,2),
    "quoteSummary" TEXT,
    "depositLink" TEXT,
    "autoTextSentAt" TIMESTAMP(3),
    "internalNotes" TEXT,

    CONSTRAINT "Lead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LeadFile" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "leadId" TEXT NOT NULL,
    "kind" "FileKind" NOT NULL,
    "originalName" TEXT NOT NULL,
    "storedName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,

    CONSTRAINT "LeadFile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Job" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "leadId" TEXT NOT NULL,
    "status" "JobStatus" NOT NULL DEFAULT 'SCHEDULED',
    "quotedPrice" DECIMAL(10,2) NOT NULL,
    "laborHours" DECIMAL(8,2) NOT NULL DEFAULT 0,
    "materialCost" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "dumpFees" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "scheduledFor" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "reviewRequestedAt" TIMESTAMP(3),
    "notes" TEXT,

    CONSTRAINT "Job_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JobCostEntry" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "jobId" TEXT NOT NULL,
    "workDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "laborHours" DECIMAL(8,2) NOT NULL DEFAULT 0,
    "materialCost" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "dumpFees" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "note" TEXT,
    "loggedByRole" TEXT NOT NULL,

    CONSTRAINT "JobCostEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Applicant" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "role" "ApplicantRole" NOT NULL,
    "yearsExperience" INTEGER NOT NULL,
    "ownTools" BOOLEAN NOT NULL,
    "notes" TEXT,
    "status" "ApplicantStatus" NOT NULL DEFAULT 'NEW',

    CONSTRAINT "Applicant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PriceSheetItem" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "category" "PriceCategory" NOT NULL,
    "label" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "description" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PriceSheetItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Lead_status_createdAt_idx" ON "Lead"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Lead_createdAt_idx" ON "Lead"("createdAt");

-- CreateIndex
CREATE INDEX "Lead_type_idx" ON "Lead"("type");

-- CreateIndex
CREATE UNIQUE INDEX "LeadFile_storedName_key" ON "LeadFile"("storedName");

-- CreateIndex
CREATE INDEX "LeadFile_leadId_idx" ON "LeadFile"("leadId");

-- CreateIndex
CREATE UNIQUE INDEX "Job_leadId_key" ON "Job"("leadId");

-- CreateIndex
CREATE INDEX "Job_status_idx" ON "Job"("status");

-- CreateIndex
CREATE INDEX "Job_completedAt_idx" ON "Job"("completedAt");

-- CreateIndex
CREATE INDEX "JobCostEntry_jobId_idx" ON "JobCostEntry"("jobId");

-- CreateIndex
CREATE INDEX "Applicant_createdAt_idx" ON "Applicant"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "PriceSheetItem_key_key" ON "PriceSheetItem"("key");

-- CreateIndex
CREATE INDEX "PriceSheetItem_category_sortOrder_idx" ON "PriceSheetItem"("category", "sortOrder");

-- AddForeignKey
ALTER TABLE "LeadFile" ADD CONSTRAINT "LeadFile_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Job" ADD CONSTRAINT "Job_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobCostEntry" ADD CONSTRAINT "JobCostEntry_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE;

