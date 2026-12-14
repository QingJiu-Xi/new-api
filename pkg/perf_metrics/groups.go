package perfmetrics

import (
	"maps"
	"slices"
	"time"

	"github.com/QuantumNous/new-api/model"
)

type GroupMetrics struct {
	Summary   *Summary      `json:"summary"`
	Groups    []GroupHealth `json:"groups"`
	WindowEnd int64         `json:"window_end"`
}

// GroupHealth combines request metrics with the latest channel probe summary.
// The two sources are kept separate so a group with no traffic can still show
// a useful channel status.
type GroupHealth struct {
	Group  string   `json:"group"`
	Models []string `json:"models"`
	*Summary
	AvgTtftMs            int64              `json:"avg_ttft_ms"`
	Recent               []SuccessRatePoint `json:"recent"`
	ProbeStatus          string             `json:"probe_status,omitempty"`
	ProbeChannels        int                `json:"probe_channels,omitempty"`
	HealthyProbeChannels int                `json:"healthy_probe_channels,omitempty"`
	LastProbeAt          int64              `json:"last_probe_at,omitempty"`
	ProbeResponseMs      int64              `json:"probe_response_ms,omitempty"`
}

// QueryGroups weights metrics by their underlying counters. The 48-hour
// timeline stays fixed when the user changes the summary window.
func QueryGroups(hours int, groups []string) (GroupMetrics, error) {
	if hours <= 0 {
		hours = 24
	}
	now := time.Now()
	start, end := queryWindow(now, hours)
	recentStart, _ := queryWindow(now, 48)
	from := min(start, recentStart)
	rows, err := model.GetGroupPerfBuckets(from, end, groups)
	if err != nil {
		return GroupMetrics{}, err
	}
	allowed := allowedGroupSet(groups)
	totals := map[string]counters{}
	models := map[string]map[string]struct{}{}
	recent := map[string]map[int64]counters{}
	for _, group := range groups {
		models[group] = map[string]struct{}{}
	}
	add := func(group, name string, ts int64, value counters) {
		if value.requestCount == 0 {
			return
		}
		if ts >= start {
			mergeModelTotals(totals, group, value)
			models[group][name] = struct{}{}
		}
		if ts >= recentStart {
			mergeModelBucket(recent, group, ts, value)
		}
	}
	for _, row := range rows {
		add(row.Group, row.ModelName, row.BucketTs, counters{
			requestCount: row.RequestCount, successCount: row.SuccessCount,
			totalLatencyMs: row.TotalLatencyMs, ttftCount: row.TtftCount,
			ttftSumMs: row.TtftSumMs, outputTokens: row.OutputTokens, generationMs: row.GenerationMs,
		})
	}
	hotBuckets.Range(func(key, value any) bool {
		k := key.(bucketKey)
		if _, ok := allowed[k.group]; ok && k.bucketTs >= from && k.bucketTs <= end {
			add(k.group, k.model, k.bucketTs, value.(*atomicBucket).snapshot())
		}
		return true
	})
	result := GroupMetrics{WindowEnd: end, Groups: make([]GroupHealth, 0, len(groups))}
	probeStats, err := model.GetGroupChannelProbeStats(groups)
	if err != nil {
		return GroupMetrics{}, err
	}
	var all counters
	for _, group := range slices.Sorted(maps.Keys(models)) {
		total := totals[group]
		all.requestCount += total.requestCount
		all.successCount += total.successCount
		all.totalLatencyMs += total.totalLatencyMs
		all.outputTokens += total.outputTokens
		all.generationMs += total.generationMs
		probe := probeStats[group]
		status := ""
		// An incomplete probe cycle is pending until every non-manually-disabled
		// channel has a recorded test result. A failed tested channel takes
		// precedence over an untested channel and marks the group degraded.
		if probe.Channels > 0 && probe.TestedChannels < probe.Channels && probe.Unavailable == 0 {
			status = "pending"
		} else if probe.Channels > 0 {
			switch {
			case probe.Unavailable == probe.Channels && probe.TestedChannels == probe.Channels:
				status = "danger"
			case probe.Unavailable > 0:
				status = "warning"
			case probe.HealthyChannels == probe.Channels:
				status = "success"
			default:
				status = "neutral"
			}
		}
		result.Groups = append(result.Groups, GroupHealth{
			Group: group, Models: slices.Sorted(maps.Keys(models[group])),
			Summary: summarize(total), AvgTtftMs: avg(total.ttftSumMs, total.ttftCount),
			Recent:      recentSuccessSeries(recent[group]),
			ProbeStatus: status, ProbeChannels: probe.Channels,
			HealthyProbeChannels: probe.HealthyChannels, LastProbeAt: probe.LastTestAt,
			ProbeResponseMs: avg(probe.ResponseTimeTotal, int64(probe.ResponseTimeCount)),
		})
	}
	result.Summary = summarize(all)
	return result, nil
}
