#![no_std]

use soroban_sdk::{
    contract, contractevent, contractimpl, contracttype, Address, Env, String,
};

#[contract]
pub struct EntitlementContract;

#[contracttype]
#[derive(Clone)]
enum DataKey {
    Admin,
    Entitlement(String, Address),
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct EntitlementChanged {
    #[topic]
    pub seed_id: String,
    #[topic]
    pub wallet: Address,
    pub active: bool,
}

#[contractimpl]
impl EntitlementContract {
    /// One-time initialization. The admin is the only issuer in pilot v1.
    pub fn __constructor(env: Env, admin: Address) {
        env.storage().instance().set(&DataKey::Admin, &admin);
    }

    /// Return the configured issuer address.
    pub fn admin(env: Env) -> Address {
        env.storage()
            .instance()
            .get(&DataKey::Admin)
            .expect("contract not initialized")
    }

    /// Grant a wallet access to one resource. Only the configured issuer may call.
    pub fn grant(env: Env, seed_id: String, wallet: Address) {
        let admin = Self::admin(env.clone());
        admin.require_auth();

        let key = DataKey::Entitlement(seed_id.clone(), wallet.clone());
        env.storage().persistent().set(&key, &true);

        EntitlementChanged {
            seed_id,
            wallet,
            active: true,
        }
        .publish(&env);
    }

    /// Revoke a wallet's access. Only the configured issuer may call.
    pub fn revoke(env: Env, seed_id: String, wallet: Address) {
        let admin = Self::admin(env.clone());
        admin.require_auth();

        let key = DataKey::Entitlement(seed_id.clone(), wallet.clone());
        env.storage().persistent().set(&key, &false);

        EntitlementChanged {
            seed_id,
            wallet,
            active: false,
        }
        .publish(&env);
    }

    /// Missing records and revoked records both return false.
    pub fn has_access(env: Env, seed_id: String, wallet: Address) -> bool {
        let key = DataKey::Entitlement(seed_id, wallet);
        env.storage().persistent().get(&key).unwrap_or(false)
    }
}

#[cfg(test)]
mod test;
