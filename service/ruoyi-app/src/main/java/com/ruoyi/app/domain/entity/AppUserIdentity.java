package com.ruoyi.app.domain.entity;

public class AppUserIdentity {
    private Long id;
    private Long userId;
    private String identityType;
    private String identifier;
    private String provider;
    private String providerAppid;
    private String providerSubject;
    private String providerUnionid;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getIdentityType() {
        return identityType;
    }

    public void setIdentityType(String identityType) {
        this.identityType = identityType;
    }

    public String getIdentifier() {
        return identifier;
    }

    public void setIdentifier(String identifier) {
        this.identifier = identifier;
    }

    public String getProvider() {
        return provider;
    }

    public void setProvider(String provider) {
        this.provider = provider;
    }

    public String getProviderAppid() {
        return providerAppid;
    }

    public void setProviderAppid(String providerAppid) {
        this.providerAppid = providerAppid;
    }

    public String getProviderSubject() {
        return providerSubject;
    }

    public void setProviderSubject(String providerSubject) {
        this.providerSubject = providerSubject;
    }

    public String getProviderUnionid() {
        return providerUnionid;
    }

    public void setProviderUnionid(String providerUnionid) {
        this.providerUnionid = providerUnionid;
    }
}
