import React from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";

describe("UI Components", () => {
  it("renders Badge text", () => {
    render(<Badge variant="success">Verified</Badge>);
    expect(screen.getByText("Verified")).toBeInTheDocument();
  });

  it("disables Button when loading", () => {
    render(<Button isLoading>Saving</Button>);
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("renders EmptyState title and description", () => {
    render(<EmptyState title="No stays" description="Try clearing filters." />);
    expect(screen.getByText("No stays")).toBeInTheDocument();
    expect(screen.getByText("Try clearing filters.")).toBeInTheDocument();
  });
});
