def test_signup_and_login(client):
    # Signup
    signup_res = client.post("/auth/signup", json={
        "email": "testuser@example.com",
        "password": "securepassword123"
    })
    assert signup_res.status_code == 201
    user_data = signup_res.json()
    assert user_data["email"] == "testuser@example.com"
    assert "id" in user_data

    # Login
    login_res = client.post("/auth/login", json={
        "email": "testuser@example.com",
        "password": "securepassword123"
    })
    assert login_res.status_code == 200
    token_data = login_res.json()
    assert "access_token" in token_data
    token = token_data["access_token"]

    # Access protected route /auth/me
    me_res = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "testuser@example.com"
