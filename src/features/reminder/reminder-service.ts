import type { Dispatch, SetStateAction } from "react";
import { apiClient } from "#/api-client.ts";
import type { Reminder } from "#/api/types.ts";

export const reminderService = {
  getReminders: async (setReminders: Dispatch<SetStateAction<Reminder[]>>) => {
    const response = await apiClient.get<Reminder[]>(`/reminders`);
    setReminders(response.data);
  },
};
