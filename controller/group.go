package controller

import (
	"net/http"
	"slices"

	"github.com/QuantumNous/new-api/model"
	"github.com/QuantumNous/new-api/service"
	"github.com/QuantumNous/new-api/setting"
	"github.com/QuantumNous/new-api/setting/ratio_setting"

	"github.com/gin-gonic/gin"
)

func GetGroups(c *gin.Context) {
	groupNames := make([]string, 0)
	for groupName := range ratio_setting.GetGroupRatioCopy() {
		groupNames = append(groupNames, groupName)
	}
	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "",
		"data":    groupNames,
	})
}

func GetUserGroups(c *gin.Context) {
	usableGroups := make(map[string]map[string]any)
	groupTypes := ratio_setting.GetGroupRatioSetting().GroupTypes.ReadAll()
	typesByGroup := make(map[string][]string)
	for groupType, groups := range groupTypes {
		for _, group := range groups {
			typesByGroup[group] = append(typesByGroup[group], groupType)
		}
	}
	groupTypeNames := make([]string, 0, len(groupTypes))
	for groupType := range groupTypes {
		groupTypeNames = append(groupTypeNames, groupType)
	}
	slices.Sort(groupTypeNames)
	for group, names := range typesByGroup {
		slices.Sort(names)
		typesByGroup[group] = names
	}
	userGroup := ""
	// /api/user/groups is public, so anonymous requests have no user id and use the public groups
	if userId := c.GetInt("id"); userId > 0 {
		userGroup, _ = model.GetUserGroup(userId, false)
	}
	userUsableGroups := service.GetUserUsableGroups(userGroup)
	for groupName, _ := range ratio_setting.GetGroupRatioCopy() {
		// UserUsableGroups contains the groups that the user can use
		if desc, ok := userUsableGroups[groupName]; ok {
			groupTypeNames := typesByGroup[groupName]
			if groupTypeNames == nil {
				groupTypeNames = []string{}
			}
			usableGroups[groupName] = map[string]any{
				"ratio":           service.GetUserGroupRatio(userGroup, groupName),
				"desc":            desc,
				"user_selectable": service.IsUserSelectableGroup(userGroup, groupName),
				"types":           groupTypeNames,
			}
		}
	}
	if _, ok := userUsableGroups["auto"]; ok {
		usableGroups["auto"] = map[string]any{
			"ratio":           "auto",
			"desc":            setting.GetUsableGroupDescription("auto"),
			"user_selectable": true,
			"types":           []string{},
		}
	}
	c.JSON(http.StatusOK, gin.H{
		"success":     true,
		"message":     "",
		"data":        usableGroups,
		"group_types": groupTypeNames,
	})
}
