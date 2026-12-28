//! Filing books into the folders of a library (design 020): what a name says about its folder
//! ([`name`]), the order a library already has ([`layout`]) and folders without books
//! ([`empty`]). All of it without the app; the job is `jobs::filing`.

pub mod empty;
pub mod layout;
pub mod name;
