export interface Balance {
  readonly eggHatchMinutes: number;
  readonly babyMinutes: number;
  readonly childMinutes: number;
  readonly teenMinutes: number;
  readonly adultMinDays: number;
  readonly adultMaxDays: number;

  readonly initialHunger: number;
  readonly initialHappiness: number;
  readonly initialWeight: number;

  readonly hungerDecayMinutes: number;
  readonly happinessDecayMinutes: number;
  readonly sleepStartHour: number;
  readonly sleepEndHour: number;
  readonly sleepDecayMultiplier: number;

  readonly poopIntervalMinutesMin: number;
  readonly poopIntervalMinutesMax: number;

  readonly sicknessBasePerHour: number;
  readonly sicknessPerPoopPerHour: number;
  readonly sicknessHungerPerHour: number;
  readonly sicknessMaxPerHour: number;

  readonly attentionIntervalMinutes: number;
  readonly careMistakeAfterMinutes: number;
  readonly disciplineScoldGain: number;
  readonly maxDiscipline: number;
  readonly fakeCallEveryMinutes: number;
  readonly fakeCallWindowMinutes: number;

  readonly neglectDeathHours: number;
  readonly sicknessDeathHours: number;

  readonly weightPerMeal: number;
  readonly weightPerSnack: number;
  readonly weightPerGame: number;
  readonly overweightThreshold: number;

  readonly absenceCapHours: number;
  readonly absenceMaxCareMistakes: number;
}
