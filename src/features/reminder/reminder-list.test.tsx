import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { apiClient } from "#/api-client.ts";
import { ReminderList } from "#/features/reminder/reminder-list.tsx";

vi.mock("#/api-client.ts", () => ({
  apiClient: { get: vi.fn() },
}));

describe("ReminderList", () => {
  it("shows the text of each reminder returned by the API", async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: [
        { id: 1, text: "Sortir le compost le dimanche soir." },
        { id: 2, text: "Tirer la chasse d'eau, même la nuit." },
      ],
    });
    render(<ReminderList />);

    expect(await screen.findByText("Sortir le compost le dimanche soir.")).toBeInTheDocument();
    expect(screen.getByText("Tirer la chasse d'eau, même la nuit.")).toBeInTheDocument();
  });
});
