package controller

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/setting/config"
	"github.com/QuantumNous/new-api/setting/ratio_setting"
	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestUpdateOptionRejectsInvalidGroupTypes(t *testing.T) {
	tests := []struct {
		name  string
		value string
	}{
		{name: "malformed map", value: `{"GPT":`},
		{name: "null map", value: `null`},
		{name: "non-array groups", value: `{"GPT":"vip"}`},
		{name: "null groups", value: `{"GPT":null}`},
		{name: "empty type name", value: `{"": ["vip"]}`},
		{name: "empty group name", value: `{"GPT":[""]}`},
		{name: "duplicate group assignment", value: `{"GPT":["vip","vip"]}`},
	}

	for _, testCase := range tests {
		t.Run(testCase.name, func(t *testing.T) {
			body, err := common.Marshal(OptionUpdateRequest{
				Key:   "group_ratio_setting.group_types",
				Value: testCase.value,
			})
			require.NoError(t, err)
			recorder := httptest.NewRecorder()
			ctx, _ := gin.CreateTestContext(recorder)
			ctx.Request = httptest.NewRequest(http.MethodPut, "/api/option/", strings.NewReader(string(body)))

			UpdateOption(ctx)

			assert.Equal(t, http.StatusOK, recorder.Code)
			assert.Contains(t, recorder.Body.String(), `"success":false`)
		})
	}
}

func TestCheckGroupTypesAndLoadPersistedOptions(t *testing.T) {
	var defaults map[string][]string
	require.NoError(t, common.UnmarshalJsonStr(ratio_setting.GroupTypes2JSONString(), &defaults))
	defaultNames := make([]string, 0, len(defaults))
	for groupType := range defaults {
		defaultNames = append(defaultNames, groupType)
	}
	assert.ElementsMatch(t, []string{
		"GPT",
		"Claude",
		"Gemini",
		"Grok",
		"Chinese models",
		"Image and video",
		"Other models",
	}, defaultNames)
	for _, groups := range defaults {
		assert.Empty(t, groups)
	}

	tests := []struct {
		name    string
		value   string
		wantErr bool
	}{
		{name: "multiple groups and types", value: `{"GPT":["standard","vip"],"Claude":["vip"]}`},
		{name: "empty mapping", value: `{}`},
		{name: "null mapping", value: `null`, wantErr: true},
		{name: "null groups", value: `{"GPT":null}`, wantErr: true},
		{name: "empty type", value: `{"": ["vip"]}`, wantErr: true},
		{name: "empty group", value: `{"GPT":[""]}`, wantErr: true},
		{name: "duplicate group within type", value: `{"GPT":["vip","vip"]}`, wantErr: true},
		{name: "invalid JSON", value: `{"GPT":`, wantErr: true},
	}

	for _, testCase := range tests {
		t.Run(testCase.name, func(t *testing.T) {
			err := ratio_setting.CheckGroupTypes(testCase.value)
			if testCase.wantErr {
				assert.Error(t, err)
				return
			}
			require.NoError(t, err)
		})
	}

	previous := ratio_setting.GroupTypes2JSONString()
	t.Cleanup(func() {
		require.NoError(t, config.GlobalConfig.LoadFromDB(map[string]string{
			"group_ratio_setting.group_types": previous,
		}))
	})

	stored := `{"GPT":["vip","default"],"Claude":["vip"]}`
	require.NoError(t, config.GlobalConfig.LoadFromDB(map[string]string{
		"group_ratio_setting.group_types": stored,
	}))
	assert.JSONEq(t, stored, ratio_setting.GroupTypes2JSONString())
}
