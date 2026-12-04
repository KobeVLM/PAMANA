package com.pamana.syllable.dto;

import java.util.Map;

public class SyllableStatusResponse {

    private String currentSubLevel;
    private int currentSetId;
    private Map<String, Integer> subLevelProgress;
    private double pagsamaAccuracy;
    private double pakingganAccuracy;
    private double kilalaninAccuracy;
    private double rhymingAccuracy;
    private double module1Accuracy;
    private boolean isComplete;
    private boolean module2Unlocked;

    public SyllableStatusResponse() {
    }

    public SyllableStatusResponse(String currentSubLevel, int currentSetId,
                                  Map<String, Integer> subLevelProgress,
                                  double pagsamaAccuracy, double pakingganAccuracy,
                                  double kilalaninAccuracy, double rhymingAccuracy,
                                  double module1Accuracy, boolean isComplete, boolean module2Unlocked) {
        this.currentSubLevel = currentSubLevel;
        this.currentSetId = currentSetId;
        this.subLevelProgress = subLevelProgress;
        this.pagsamaAccuracy = pagsamaAccuracy;
        this.pakingganAccuracy = pakingganAccuracy;
        this.kilalaninAccuracy = kilalaninAccuracy;
        this.rhymingAccuracy = rhymingAccuracy;
        this.module1Accuracy = module1Accuracy;
        this.isComplete = isComplete;
        this.module2Unlocked = module2Unlocked;
    }

    public String getCurrentSubLevel() {
        return currentSubLevel;
    }

    public void setCurrentSubLevel(String currentSubLevel) {
        this.currentSubLevel = currentSubLevel;
    }

    public int getCurrentSetId() {
        return currentSetId;
    }

    public void setCurrentSetId(int currentSetId) {
        this.currentSetId = currentSetId;
    }

    public Map<String, Integer> getSubLevelProgress() {
        return subLevelProgress;
    }

    public void setSubLevelProgress(Map<String, Integer> subLevelProgress) {
        this.subLevelProgress = subLevelProgress;
    }

    // Getters and Setters
    public double getPagsamaAccuracy() {
        return pagsamaAccuracy;
    }

    public void setPagsamaAccuracy(double pagsamaAccuracy) {
        this.pagsamaAccuracy = pagsamaAccuracy;
    }

    public double getPakingganAccuracy() {
        return pakingganAccuracy;
    }

    public void setPakingganAccuracy(double pakingganAccuracy) {
        this.pakingganAccuracy = pakingganAccuracy;
    }

    public double getKilalaninAccuracy() {
        return kilalaninAccuracy;
    }

    public void setKilalaninAccuracy(double kilalaninAccuracy) {
        this.kilalaninAccuracy = kilalaninAccuracy;
    }

    public double getRhymingAccuracy() {
        return rhymingAccuracy;
    }

    public void setRhymingAccuracy(double rhymingAccuracy) {
        this.rhymingAccuracy = rhymingAccuracy;
    }

    public double getModule1Accuracy() {
        return module1Accuracy;
    }

    public void setModule1Accuracy(double module1Accuracy) {
        this.module1Accuracy = module1Accuracy;
    }

    public boolean isComplete() {
        return isComplete;
    }

    public void setComplete(boolean complete) {
        isComplete = complete;
    }

    public boolean isModule2Unlocked() {
        return module2Unlocked;
    }

    public void setModule2Unlocked(boolean module2Unlocked) {
        this.module2Unlocked = module2Unlocked;
    }
}
