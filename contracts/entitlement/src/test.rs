use super::*;
use soroban_sdk::{testutils::Address as _, Env};

#[test]
fn grant_and_revoke_entitlement() {
    let env = Env::default();
    env.mock_all_auths();

    let issuer = Address::generate(&env);
    let wallet = Address::generate(&env);
    let other_wallet = Address::generate(&env);
    let seed_id = String::from_str(&env, "genesis-seed-001");

    let contract_id = env.register(EntitlementContract, (&issuer,));
    let client = EntitlementContractClient::new(&env, &contract_id);

    assert!(!client.has_access(&seed_id, &wallet));
    assert!(!client.has_access(&seed_id, &other_wallet));

    client.grant(&seed_id, &wallet);
    assert!(client.has_access(&seed_id, &wallet));
    assert!(!client.has_access(&seed_id, &other_wallet));

    client.grant(&seed_id, &wallet);
    assert!(client.has_access(&seed_id, &wallet));

    client.revoke(&seed_id, &wallet);
    assert!(!client.has_access(&seed_id, &wallet));

    client.revoke(&seed_id, &wallet);
    assert!(!client.has_access(&seed_id, &wallet));
}

#[test]
fn entitlements_are_isolated_by_resource_and_wallet() {
    let env = Env::default();
    env.mock_all_auths();

    let issuer = Address::generate(&env);
    let wallet = Address::generate(&env);
    let seed_a = String::from_str(&env, "genesis-seed-001");
    let seed_b = String::from_str(&env, "genesis-seed-002");

    let contract_id = env.register(EntitlementContract, (&issuer,));
    let client = EntitlementContractClient::new(&env, &contract_id);

    client.grant(&seed_a, &wallet);

    assert!(client.has_access(&seed_a, &wallet));
    assert!(!client.has_access(&seed_b, &wallet));
}

#[test]
#[should_panic]
fn grant_without_issuer_authorization_is_rejected() {
    let env = Env::default();
    let issuer = Address::generate(&env);
    let wallet = Address::generate(&env);
    let seed_id = String::from_str(&env, "genesis-seed-001");

    let contract_id = env.register(EntitlementContract, (&issuer,));
    let client = EntitlementContractClient::new(&env, &contract_id);

    // No mocked auth is installed: require_auth must reject this call.
    client.grant(&seed_id, &wallet);
}

#[test]
#[should_panic]
fn revoke_without_issuer_authorization_is_rejected() {
    let env = Env::default();
    let issuer = Address::generate(&env);
    let wallet = Address::generate(&env);
    let seed_id = String::from_str(&env, "genesis-seed-001");

    let contract_id = env.register(EntitlementContract, (&issuer,));
    let client = EntitlementContractClient::new(&env, &contract_id);

    client.revoke(&seed_id, &wallet);
}
