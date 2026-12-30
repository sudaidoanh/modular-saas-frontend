import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const k8sDir = path.resolve(process.cwd(), "deploy", "k8s");
const deploymentPath = path.join(k8sDir, "web-deployment.yaml");
const kustomizationPath = path.join(k8sDir, "kustomization.yaml");

describe("Kubernetes frontend manifests (deploy/k8s)", () => {
  it("defines hardened Deployment, Service, and HPA in web-deployment.yaml", () => {
    expect(fs.existsSync(deploymentPath)).toBe(true);
    const content = fs.readFileSync(deploymentPath, "utf8");

    // Multi-document YAML containing Deployment, Service, and HorizontalPodAutoscaler
    expect(content).toMatch(/apiVersion:\s*apps\/v1/);
    expect(content).toMatch(/kind:\s*Deployment/);
    expect(content).toMatch(/name:\s*msb-web/);
    expect((content.match(/namespace:\s*modular-saas/g) ?? []).length).toBe(3);
    expect(content).toMatch(/replicas:\s*2/);
    expect(content).toContain("ghcr.io/sudaidoanh/modular-saas-frontend:latest");
    expect(content).toMatch(/containerPort:\s*3000/);

    // Required SSR + client API environment variables
    expect(content).toContain("INTERNAL_API_BASE");
    expect(content).toContain("VITE_API_BASE");
    expect(content).toContain("https://api.saas.example.com");
    expect(content).not.toContain("https://api.example.com");

    // Non-root hardened pod + container security context with seccompProfile
    expect(content).toMatch(/runAsNonRoot:\s*true/);
    expect(content).toMatch(/seccompProfile:\s*\r?\n\s*type:\s*RuntimeDefault/);
    expect(content).toMatch(/allowPrivilegeEscalation:\s*false/);
    expect(content).toMatch(/drop:\s*(?:\r?\n\s*-\s*["']?ALL["']?|\[\s*["']?ALL["']?\s*\])/);

    // Health probes targeting / on port 3000
    expect(content).toMatch(/livenessProbe:/);
    expect(content).toMatch(/readinessProbe:/);
    expect(content).toMatch(/path:\s*\//);
    expect(content).toMatch(/port:\s*3000/);

    // Resource requests & limits
    expect(content).toMatch(/requests:/);
    expect(content).toMatch(/limits:/);

    // Service exposing port 80 -> targetPort 3000
    expect(content).toMatch(/kind:\s*Service/);
    expect(content).toMatch(/port:\s*80/);
    expect(content).toMatch(/targetPort:\s*3000/);

    // Autoscaling HPA (2..10 replicas @ 75% CPU)
    expect(content).toMatch(/apiVersion:\s*autoscaling\/v2/);
    expect(content).toMatch(/kind:\s*HorizontalPodAutoscaler/);
    expect(content).toMatch(/minReplicas:\s*2/);
    expect(content).toMatch(/maxReplicas:\s*10/);
    expect(content).toMatch(/averageUtilization:\s*75/);
  });

  it("references web-deployment.yaml in kustomization.yaml", () => {
    expect(fs.existsSync(kustomizationPath)).toBe(true);
    const content = fs.readFileSync(kustomizationPath, "utf8");

    expect(content).toMatch(/apiVersion:\s*kustomize\.config\.k8s\.io\/v1beta1/);
    expect(content).toMatch(/kind:\s*Kustomization/);
    expect(content).toMatch(/namespace:\s*modular-saas/);
    expect(content).toMatch(/resources:/);
    expect(content).toContain("web-deployment.yaml");
  });
});
