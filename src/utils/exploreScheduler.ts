import type {
  ExploreDaySchedule,
  ExploreDestinationCandidate,
  ExplorePlaceStop,
  ExploreRouteSummary,
  ExploreSearchRequest,
  ExploreTimelineItem,
  ExploreTravelAdvisoryTips,
  SerializedOpeningPeriod,
} from '../types/explore';

function formatMinutesAsTime(totalMin: number): string {
  const normalized = ((Math.round(totalMin) % (24 * 60)) + 24 * 60) % (24 * 60);
  const hrs = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const period = hrs >= 12 ? 'PM' : 'AM';
  const displayHr = hrs % 12 === 0 ? 12 : hrs % 12;
  return `${String(displayHr).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${period}`;
}

function addDaysToIso(isoDate: string, offsetDays: number): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + offsetDays));
}

function formatDayDateLabel(isoDate: string, dayOffset: number): string {
  const dt = addDaysToIso(isoDate, dayOffset);
  return dt.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

function evaluateOpeningHours(
  periods: SerializedOpeningPeriod[] | undefined,
  dayOfWeek: number,
  arrivalMin: number,
  departureMin: number
): { status: 'open' | 'closed' | 'hours_unavailable'; note: string } {
  if (!periods || periods.length === 0) {
    return {
      status: 'hours_unavailable',
      note: 'Opening hours not listed on Google Places — confirm locally before visiting.',
    };
  }

  // Check if place is open 24 hours (Google Places represents 24/7 as single period day 0, 00:00 with no close)
  if (
    periods.length === 1 &&
    periods[0].openDay === 0 &&
    periods[0].openHour === 0 &&
    periods[0].openMinute === 0 &&
    periods[0].closeDay === undefined
  ) {
    return {
      status: 'open',
      note: 'Listed as open 24 hours on Google Places.',
    };
  }

  const dayPeriods = periods.filter((p) => p.openDay === dayOfWeek);
  if (dayPeriods.length === 0) {
    return {
      status: 'closed',
      note: 'Google Places regular hours indicate closed on this day of the week.',
    };
  }

  const arrTime = ((arrivalMin % 1440) + 1440) % 1440;
  const depTime = ((departureMin % 1440) + 1440) % 1440;

  for (const p of dayPeriods) {
    const openMins = p.openHour * 60 + p.openMinute;
    let closeMins = 24 * 60;
    if (p.closeHour !== undefined && p.closeMinute !== undefined) {
      if (p.closeDay !== undefined && p.closeDay !== p.openDay) {
        closeMins = 24 * 60 + p.closeHour * 60 + p.closeMinute;
      } else {
        closeMins = p.closeHour * 60 + p.closeMinute;
      }
    }

    if (arrTime >= openMins && depTime <= closeMins) {
      const openText = formatMinutesAsTime(openMins);
      const closeText = closeMins >= 24 * 60 ? 'Midnight' : formatMinutesAsTime(closeMins);
      return {
        status: 'open',
        note: `Open ${openText} – ${closeText} (Google Places hours).`,
      };
    }

    if (arrTime < closeMins && depTime > openMins) {
      const openText = formatMinutesAsTime(openMins);
      const closeText = closeMins >= 24 * 60 ? 'Midnight' : formatMinutesAsTime(closeMins);
      return {
        status: 'closed',
        note: `Partially outside listed hours (${openText} – ${closeText}); consider adjusting timing.`,
      };
    }
  }

  const first = dayPeriods[0];
  const openText = formatMinutesAsTime(first.openHour * 60 + first.openMinute);
  const closeText =
    first.closeHour !== undefined && first.closeMinute !== undefined
      ? formatMinutesAsTime(first.closeHour * 60 + first.closeMinute)
      : 'late';
  return {
    status: 'closed',
    note: `Planned visit falls outside listed hours (${openText} – ${closeText}).`,
  };
}

export function getRecommendedStartMinutes(request: ExploreSearchRequest, oneWayMin: number): number {
  const prefersRelaxed =
    request.preferences.includes('Relaxed journey') ||
    request.groupType === 'Senior citizens';
  const prefersMax = request.preferences.includes('Maximum sightseeing');

  if (request.durationDays === 1) {
    if (prefersMax || oneWayMin >= 150) return 6 * 60; // 06:00 AM
    if (prefersRelaxed) return 7 * 60 + 30; // 07:30 AM
    return 6 * 60 + 30; // 06:30 AM
  }
  if (prefersRelaxed) return 7 * 60 + 30;
  return 6 * 60 + 30;
}

export function buildExploreSchedule(params: {
  request: ExploreSearchRequest;
  destination: ExploreDestinationCandidate;
  stops: ExplorePlaceStop[];
  route: ExploreRouteSummary;
}): { schedule: ExploreDaySchedule[]; tips: ExploreTravelAdvisoryTips } {
  const { request, destination, stops, route } = params;
  const daysCount = Math.max(1, request.durationDays);
  const startMin = getRecommendedStartMinutes(request, destination.oneWayDurationMin);

  const sightseeingAndMeals = stops.filter((s) => s.kind !== 'stay');
  const stayStops = stops.filter((s) => s.kind === 'stay');

  // Partition non-stay stops across days proportionally while keeping chronological order
  const dayBuckets: ExplorePlaceStop[][] = Array.from({ length: daysCount }, () => []);

  if (daysCount === 1) {
    dayBuckets[0] = sightseeingAndMeals;
  } else {
    sightseeingAndMeals.forEach((stop, idx) => {
      const assigned =
        typeof stop.dayAssignment === 'number' &&
        stop.dayAssignment >= 1 &&
        stop.dayAssignment <= daysCount
          ? stop.dayAssignment - 1
          : Math.min(daysCount - 1, Math.floor((idx * daysCount) / Math.max(1, sightseeingAndMeals.length)));
      dayBuckets[assigned].push(stop);
    });

    // Ensure Day 1 doesn't hold everything if dayAssignment wasn't balanced
    if (dayBuckets.some((b) => b.length === 0) && sightseeingAndMeals.length >= daysCount) {
      dayBuckets.forEach((b) => (b.length = 0));
      sightseeingAndMeals.forEach((stop, idx) => {
        const target = Math.min(
          daysCount - 1,
          Math.floor((idx * daysCount) / sightseeingAndMeals.length)
        );
        dayBuckets[target].push(stop);
      });
    }
  }

  let globalLegCursor = 0;
  const schedule: ExploreDaySchedule[] = [];

  for (let dIdx = 0; dIdx < daysCount; dIdx += 1) {
    const dayNumber = dIdx + 1;
    const isFirstDay = dayNumber === 1;
    const isLastDay = dayNumber === daysCount;
    const dayDate = addDaysToIso(request.travelDate, dIdx);
    const dayOfWeek = dayDate.getUTCDay();
    const dateLabel = `Day ${dayNumber} · ${formatDayDateLabel(request.travelDate, dIdx)}`;

    let cursorMin = isFirstDay
      ? startMin
      : request.preferences.includes('Relaxed journey')
        ? 8 * 60 + 30
        : 8 * 60;

    const dayStops = dayBuckets[dIdx];
    const items: ExploreTimelineItem[] = [];
    let totalDayDriveMin = 0;
    let totalDayDistanceKm = 0;
    const warnings: string[] = [];

    dayStops.forEach((stop, localIdx) => {
      let legMin = 0;
      let legKm = 0;

      if (isFirstDay && localIdx === 0) {
        legMin = route.legDurationsMin[0] ?? destination.oneWayDurationMin;
        legKm = route.legDistancesKm[0] ?? destination.distanceKm;
        globalLegCursor = 1;
      } else if (globalLegCursor < route.legDurationsMin.length) {
        legMin = route.legDurationsMin[globalLegCursor] ?? 18;
        legKm = route.legDistancesKm[globalLegCursor] ?? 8;
        globalLegCursor += 1;
      } else {
        legMin = 15;
        legKm = 6;
      }

      cursorMin += legMin;
      totalDayDriveMin += legMin;
      totalDayDistanceKm += legKm;

      const arrivalMin = cursorMin;
      const durationMin = Math.max(20, stop.recommendedDurationMin || 60);
      const departureMin = arrivalMin + durationMin;
      cursorMin = departureMin;

      const hoursCheck = evaluateOpeningHours(
        stop.openingPeriods,
        dayOfWeek,
        arrivalMin,
        departureMin
      );

      if (hoursCheck.status === 'closed') {
        warnings.push(`${stop.name}: ${hoursCheck.note}`);
      }

      items.push({
        stop,
        dayNumber,
        arrivalTime: formatMinutesAsTime(arrivalMin),
        departureTime: formatMinutesAsTime(departureMin),
        driveFromPrevMin: Math.round(legMin),
        driveFromPrevKm: Math.round(legKm * 10) / 10,
        openingStatus: hoursCheck.status,
        openingNote: hoursCheck.note,
        orderIndex: localIdx,
      });
    });

    // Add overnight stay check-in on non-final days
    let checkInNote: string | undefined;
    let checkOutNote: string | undefined;
    if (!isFirstDay && stayStops.length > 0) {
      checkOutNote = `Morning check-out around 08:30 AM from ${stayStops[0].name} area.`;
    }
    if (!isLastDay) {
      const checkInStart = Math.max(cursorMin + 20, 17 * 60);
      const stayLabel = stayStops[0]?.name || `${destination.name} stay area`;
      checkInNote = `Suggested overnight check-in at ${stayLabel} around ${formatMinutesAsTime(checkInStart)}.`;
    }

    let returnLeg: ExploreDaySchedule['returnLeg'];
    if (isLastDay) {
      const returnDriveMin = route.returnDriveMinutes || destination.oneWayDurationMin;
      const returnDistKm = route.returnDistanceKm || destination.distanceKm;
      const departReturnMin = cursorMin + 15;
      const arriveHomeMin = departReturnMin + returnDriveMin;
      totalDayDriveMin += returnDriveMin;
      totalDayDistanceKm += returnDistKm;

      const arrivesAfterDark = arriveHomeMin >= 18 * 60 + 45;
      if (arrivesAfterDark) {
        warnings.push(
          `Expected arrival back in ${request.originLocation.mainText} is after sunset (~${formatMinutesAsTime(arriveHomeMin)}). Leave slightly earlier or trim a stop for daytime driving.`
        );
      }
      if (arriveHomeMin >= 22 * 60 + 30) {
        warnings.push(
          'Schedule runs very late for a single day. Consider removing an optional stop or starting earlier.'
        );
      }

      returnLeg = {
        departureTime: formatMinutesAsTime(departReturnMin),
        arrivalHomeTime: formatMinutesAsTime(arriveHomeMin),
        driveMinutes: Math.round(returnDriveMin),
        distanceKm: Math.round(returnDistKm),
        arrivesAfterDark,
      };
    }

    const headline =
      daysCount === 1
        ? `${destination.name} Day Excursion`
        : isFirstDay
          ? `Departure & Exploring ${destination.name}`
          : isLastDay
            ? `Final Highlights & Return to ${request.originLocation.mainText}`
            : `Full Day in ${destination.name}`;

    schedule.push({
      dayNumber,
      dateLabel,
      headline,
      items,
      checkInNote,
      checkOutNote,
      returnLeg,
      totalDayDriveMin: Math.round(totalDayDriveMin),
      totalDayDistanceKm: Math.round(totalDayDistanceKm),
      feasibilityWarnings: warnings,
    });
  }

  const startDate = addDaysToIso(request.travelDate, 0);
  const startDow = startDate.getUTCDay();
  const isWeekend = startDow === 0 || startDow === 6;
  const formattedDate = startDate.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const monthIdx = startDate.getUTCMonth(); // 0..11

  let seasonalNote =
    'Check regional road advisories before departure, especially for ghat or coastal stretches.';
  if (monthIdx >= 5 && monthIdx <= 8) {
    seasonalNote =
      'Monsoon months bring lush waterfalls and greenery, along with heavier rain and slippery ghat roads—carry rain gear and plan buffer time.';
  } else if (monthIdx >= 9 || monthIdx <= 1) {
    seasonalNote =
      'Post-monsoon and winter months generally bring clearer road visibility and comfortable sightseeing temperatures; weekend spots may see higher crowds.';
  } else {
    seasonalNote =
      'Summer months can be warm midday—prioritize early morning starts, shaded waterfalls, or coastal breeze timings.';
  }

  const anyClosed = schedule.some((d) =>
    d.items.some((item) => item.openingStatus === 'closed')
  );
  const anyMissingHours = schedule.some((d) =>
    d.items.some((item) => item.openingStatus === 'hours_unavailable')
  );

  const lastDayReturn = schedule[schedule.length - 1]?.returnLeg;
  const daylightNote = lastDayReturn?.arrivesAfterDark
    ? `Estimated return reaches ${request.originLocation.mainText} around ${lastDayReturn.arrivalHomeTime} (after sunset). Starting 45–60 minutes earlier keeps more highway driving in daylight.`
    : `With a ${formatMinutesAsTime(startMin)} departure, your return journey reaches ${request.originLocation.mainText} around ${lastDayReturn?.arrivalHomeTime || 'evening'}.`;

  const hoursVerificationNote = anyClosed
    ? 'One or more stops show regular Google Places hours outside your planned slot—review the highlighted stops in the timeline.'
    : anyMissingHours
      ? 'Some natural viewpoints, waterfalls, or temples do not list formal opening hours on Google Places—confirm local access before heading out.'
      : 'All listed stops with Google Places hours fall within open windows for your travel date.';

  const tips: ExploreTravelAdvisoryTips = {
    dateSummary: `${formattedDate} (${isWeekend ? 'Weekend — expect brisk popular-spot traffic' : 'Weekday — calmer roads and viewpoints'})`,
    isWeekend,
    recommendedStartWindow: `${formatMinutesAsTime(startMin)} from ${request.originLocation.mainText}`,
    daylightNote,
    hoursVerificationNote,
    seasonalNote,
    liveDataDisclaimer:
      'Drive distances and durations come from Google Routes API; place hours and addresses come from Google Places API. Live weather, sudden road closures, fuel prices, and on-site entry fees are not live-fetched—verify conditions before departure.',
  };

  return { schedule, tips };
}
